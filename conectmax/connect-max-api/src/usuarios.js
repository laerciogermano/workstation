/**
 * Contas, perfis (personas) e login.
 *
 *   POST /auth/login           { email, senha } → { token, usuario }
 *   GET  /auth/me              quem sou, perfil, permissões, escopo
 *   POST /auth/senha           { senhaAtual, novaSenha }
 *   GET  /admin/permissoes     catálogo de permissões
 *   GET  /admin/vendedores     vendedores do funil (para vincular a uma conta)
 *   GET|POST /admin/perfis · PATCH|DELETE /admin/perfis/:id
 *   GET|POST /admin/usuarios · PATCH /admin/usuarios/:id
 *
 * Token: HMAC-SHA256 stateless (12 h). As permissões são lidas do banco a cada requisição,
 * então o que o admin muda no perfil vale na hora. A chave de aplicação (API_KEY) segue valendo
 * como acesso total de serviço.
 */
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';
import { lockedFranquiaId } from './franquia.js';
import { PERFIS_PADRAO, PERMISSOES, TODAS } from './rbac.js';

const scryptAsync = promisify(scrypt);
const S = 'fornetech';
const TOKEN_TTL_S = 12 * 3600;
let pronto = null;

const DDL = `
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.perfil (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  descricao TEXT,
  escopo TEXT NOT NULL DEFAULT 'proprio' CHECK (escopo IN ('todos','proprio')),
  permissoes TEXT[] NOT NULL DEFAULT '{}',
  sistema BOOLEAN NOT NULL DEFAULT false,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_perfil_nome ON ${S}.perfil (lower(nome));
CREATE TABLE IF NOT EXISTS ${S}.usuario (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  senha_hash TEXT NOT NULL,
  perfil_id BIGINT NOT NULL REFERENCES ${S}.perfil(id),
  vendedor_nome TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  ultimo_login TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_usuario_email ON ${S}.usuario (lower(email));
`;

export function garantirSchema() {
  pronto ??= (async () => {
    await query(DDL);
    for (const p of PERFIS_PADRAO) {
      await query(
        `INSERT INTO ${S}.perfil (nome, descricao, escopo, permissoes, sistema)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (lower(nome)) DO NOTHING`,
        [p.nome, p.descricao, p.escopo, p.permissoes, Boolean(p.sistema)],
      );
    }
    // Perfis já gravados não recebem permissão nova no INSERT acima.
    await query(
      `UPDATE ${S}.perfil
          SET permissoes = permissoes || ARRAY['contas-a-pagar:ler']
        WHERE lower(nome) IN ('admin', 'gerente', 'financeiro')
          AND NOT ('contas-a-pagar:ler' = ANY(permissoes))`,
    );
    await query(
      `UPDATE ${S}.perfil
          SET permissoes = permissoes || ARRAY['fluxo-caixa:ler']
        WHERE lower(nome) IN ('admin', 'gerente', 'financeiro')
          AND NOT ('fluxo-caixa:ler' = ANY(permissoes))`,
    );
    await query(
      `UPDATE ${S}.perfil
          SET permissoes = permissoes || ARRAY['fluxo-caixa:editar']
        WHERE lower(nome) IN ('admin', 'financeiro')
          AND NOT ('fluxo-caixa:editar' = ANY(permissoes))`,
    );
  })().catch((e) => {
    pronto = null;
    throw e;
  });
  return pronto;
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status, expose: true });
}

/* --------------------------------------------------------- senha e token */

export async function hashSenha(senha) {
  const salt = randomBytes(16);
  const h = await scryptAsync(senha, salt, 64);
  return `scrypt$${salt.toString('base64')}$${h.toString('base64')}`;
}

async function confere(senha, guardado) {
  const [alg, salt, hash] = String(guardado).split('$');
  if (alg !== 'scrypt' || !salt || !hash) return false;
  const esperado = Buffer.from(hash, 'base64');
  const h = await scryptAsync(senha, Buffer.from(salt, 'base64'), esperado.length);
  return timingSafeEqual(h, esperado);
}

const segredo = () => process.env.AUTH_SECRET || process.env.API_KEY || '';
const b64 = (b) => Buffer.from(b).toString('base64url');
const assina = (corpo) => createHmac('sha256', segredo()).update(corpo).digest('base64url');

function emitirToken(uid) {
  const corpo = b64(JSON.stringify({ uid, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_S }));
  return `${corpo}.${assina(corpo)}`;
}

function lerToken(token) {
  if (!segredo()) return null;
  const [corpo, sig] = String(token).split('.');
  if (!corpo || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(assina(corpo));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const d = JSON.parse(Buffer.from(corpo, 'base64url').toString());
    return d.exp > Date.now() / 1000 ? d : null;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------- principal */

const SELECT_USUARIO = `
  SELECT u.id, u.nome, u.email, u.vendedor_nome, u.ativo, u.perfil_id,
         p.nome AS perfil, p.escopo, p.permissoes, p.sistema
  FROM ${S}.usuario u JOIN ${S}.perfil p ON p.id = u.perfil_id`;

function principalDe(r) {
  return {
    tipo: 'usuario',
    id: Number(r.id),
    nome: r.nome,
    email: r.email,
    perfil: r.perfil,
    perfilId: Number(r.perfil_id),
    escopo: r.escopo,
    vendedorNome: r.vendedor_nome,
    permissoes: r.sistema ? '*' : new Set(r.permissoes),
    lista: r.sistema ? TODAS : r.permissoes,
  };
}

/** Bearer <token de login>. null = token inválido, expirado ou conta inativa. */
export async function principalDoToken(token) {
  const d = lerToken(token);
  if (!d) return null;
  await garantirSchema();
  const { rows } = await query(`${SELECT_USUARIO} WHERE u.id=$1 AND u.ativo`, [d.uid]);
  if (!rows[0]) return null;
  const p = principalDe(rows[0]);
  // Conta "proprio" sem vendedor vinculado não enxerga nada em vez de enxergar tudo.
  if (p.escopo === 'proprio' && !p.vendedorNome) p.vendedorNome = '\u0000sem-vendedor';
  return p;
}

export const PRINCIPAL_CHAVE = {
  tipo: 'chave',
  nome: 'chave de aplicação',
  perfil: 'servico',
  escopo: 'todos',
  vendedorNome: null,
  permissoes: '*',
  lista: TODAS,
};

/* ------------------------------------------------------------------ login */

const HASH_FALSO = `scrypt$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(64).toString('base64')}`;
const falhas = new Map();
// Por email (não depende do IP, que o cliente pode variar) e por IP+email; janela de 1 min.
const LIMITES = [['email', 10], ['ip', 5]];
const chaves = (email, ip) => [`email|${email}`, `ip|${ip}|${email}`];
function limite(email, ip) {
  chaves(email, ip).forEach((k, i) => {
    const f = falhas.get(k);
    if (f && f.n >= LIMITES[i][1] && Date.now() < f.ate) throw httpError(429, 'muitas tentativas; aguarde 1 minuto');
  });
}
function falhou(email, ip) {
  for (const k of chaves(email, ip)) {
    const f = falhas.get(k) || { n: 0, ate: 0 };
    f.n = Date.now() < f.ate ? f.n + 1 : 1;
    f.ate = Date.now() + 60_000;
    falhas.set(k, f);
  }
}

async function login(body, ip) {
  if (!segredo()) throw httpError(503, 'AUTH_SECRET/API_KEY não configurada');
  const email = String(body?.email || '').trim().toLowerCase();
  const senha = String(body?.senha || '');
  if (!email || !senha) throw httpError(400, 'email e senha são obrigatórios');
  limite(email, ip);
  const { rows } = await query(
    `${SELECT_USUARIO.replace('SELECT u.id,', 'SELECT u.senha_hash, u.id,')} WHERE lower(u.email)=$1`,
    [email],
  );
  const r = rows[0];
  // Mesmo custo e mesma mensagem para conta inexistente, inativa ou senha errada.
  const ok = await confere(senha, r?.senha_hash ?? HASH_FALSO);
  if (!r || !r.ativo || !ok) {
    falhou(email, ip);
    throw httpError(401, 'email ou senha inválidos');
  }
  for (const k of chaves(email, ip)) falhas.delete(k);
  await query(`UPDATE ${S}.usuario SET ultimo_login=now() WHERE id=$1`, [r.id]);
  return {
    token: emitirToken(Number(r.id)),
    tipo: 'Bearer',
    expiraEmSegundos: TOKEN_TTL_S,
    usuario: perfilPublico(principalDe(r)),
  };
}

const perfilPublico = (p) => ({
  id: p.id ?? null,
  nome: p.nome,
  email: p.email ?? null,
  perfil: p.perfil,
  escopo: p.escopo,
  vendedor: p.vendedorNome && !p.vendedorNome.startsWith('\u0000') ? p.vendedorNome : null,
  permissoes: p.lista,
});

async function trocarSenha(principal, body) {
  if (principal.tipo !== 'usuario') throw httpError(400, 'só contas de usuário têm senha');
  const nova = String(body?.novaSenha || '');
  if (nova.length < 8) throw httpError(400, 'novaSenha precisa de 8 caracteres ou mais');
  const { rows } = await query(`SELECT senha_hash FROM ${S}.usuario WHERE id=$1`, [principal.id]);
  if (!(await confere(String(body?.senhaAtual || ''), rows[0].senha_hash))) {
    throw httpError(401, 'senha atual incorreta');
  }
  await query(`UPDATE ${S}.usuario SET senha_hash=$2 WHERE id=$1`, [principal.id, await hashSenha(nova)]);
  return { ok: true };
}

/* ------------------------------------------------------------------ admin */

const perfilJson = (r) => ({
  id: Number(r.id),
  nome: r.nome,
  descricao: r.descricao,
  escopo: r.escopo,
  permissoes: r.sistema ? TODAS : r.permissoes,
  sistema: r.sistema,
  usuarios: r.usuarios != null ? Number(r.usuarios) : undefined,
});

const usuarioJson = (r) => ({
  id: Number(r.id),
  nome: r.nome,
  email: r.email,
  perfilId: Number(r.perfil_id),
  perfil: r.perfil,
  vendedor: r.vendedor_nome,
  ativo: r.ativo,
  ultimoLogin: r.ultimo_login ? new Date(r.ultimo_login).toISOString() : null,
});

function validarPerfil(body, { parcial }) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'corpo deve ser um objeto JSON');
  const out = {};
  if (!parcial || 'nome' in body) {
    const nome = String(body.nome ?? '').trim();
    if (!nome) throw httpError(400, 'nome é obrigatório');
    out.nome = nome;
  }
  if ('descricao' in body) out.descricao = body.descricao == null ? null : String(body.descricao);
  if (!parcial || 'escopo' in body) {
    if (!['todos', 'proprio'].includes(body.escopo)) throw httpError(400, "escopo deve ser 'todos' ou 'proprio'");
    out.escopo = body.escopo;
  }
  if (!parcial || 'permissoes' in body) {
    if (!Array.isArray(body.permissoes)) throw httpError(400, 'permissoes deve ser uma lista');
    const invalidas = body.permissoes.filter((p) => !(p in PERMISSOES));
    if (invalidas.length) throw httpError(400, `permissões desconhecidas: ${invalidas.join(', ')}`);
    out.permissoes = [...new Set(body.permissoes)];
  }
  return out;
}

const completo = (p) => p?.permissoes === '*';

/** Quem não é admin completo só concede o que tem e nunca mexe em perfil/conta de sistema. */
function podeConceder(principal, perfil) {
  if (completo(principal)) return true;
  if (perfil.sistema) return false;
  return perfil.permissoes.every((x) => principal.permissoes.has(x));
}

function semEscalada(principal, permissoes) {
  if (completo(principal)) return;
  const fora = permissoes.filter((x) => !principal.permissoes.has(x));
  if (fora.length) throw httpError(403, `você não pode conceder permissões que não tem: ${fora.join(', ')}`);
}

const unico = (e, msg) => (e?.code === '23505' ? httpError(409, msg) : e);

async function perfis() {
  const { rows } = await query(
    `SELECT p.*, (SELECT count(*) FROM ${S}.usuario u WHERE u.perfil_id=p.id) AS usuarios
     FROM ${S}.perfil p ORDER BY p.id`,
  );
  return { total: rows.length, perfis: rows.map(perfilJson) };
}

async function criarPerfil(body, principal) {
  const c = validarPerfil(body, { parcial: false });
  semEscalada(principal, c.permissoes);
  try {
    const { rows } = await query(
      `INSERT INTO ${S}.perfil (nome, descricao, escopo, permissoes) VALUES ($1,$2,$3,$4) RETURNING *`,
      [c.nome, c.descricao ?? null, c.escopo, c.permissoes],
    );
    return { perfil: perfilJson(rows[0]) };
  } catch (e) {
    throw unico(e, 'já existe um perfil com esse nome');
  }
}

async function perfilEditavel(id) {
  const { rows } = await query(`SELECT * FROM ${S}.perfil WHERE id=$1`, [id]);
  if (!rows[0]) throw httpError(404, 'perfil não encontrado');
  if (rows[0].sistema) throw httpError(403, 'o perfil admin não pode ser alterado');
  return rows[0];
}

async function editarPerfil(id, body, principal) {
  const atual = await perfilEditavel(id);
  if (principal?.perfilId === id) throw httpError(409, 'você não pode editar o próprio perfil');
  const c = validarPerfil(body, { parcial: true });
  if (c.permissoes) semEscalada(principal, c.permissoes);
  // Perfil que já tem permissões fora do alcance de quem edita também não pode ser mexido.
  if (!completo(principal) && !atual.permissoes.every((x) => principal.permissoes.has(x))) {
    throw httpError(403, 'você não pode editar um perfil com permissões que não tem');
  }
  const chaves = Object.keys(c);
  if (!chaves.length) throw httpError(400, 'nenhum campo para alterar');
  try {
    const { rows } = await query(
      `UPDATE ${S}.perfil SET ${chaves.map((k, i) => `${k}=$${i + 2}`).join(',')} WHERE id=$1 RETURNING *`,
      [id, ...chaves.map((k) => c[k])],
    );
    return { perfil: perfilJson(rows[0]) };
  } catch (e) {
    throw unico(e, 'já existe um perfil com esse nome');
  }
}

async function apagarPerfil(id) {
  await perfilEditavel(id);
  const { rows } = await query(`SELECT count(*)::int AS n FROM ${S}.usuario WHERE perfil_id=$1`, [id]);
  if (rows[0].n) throw httpError(409, `perfil em uso por ${rows[0].n} usuário(s)`);
  await query(`DELETE FROM ${S}.perfil WHERE id=$1`, [id]);
  return { ok: true };
}

async function usuarios() {
  const { rows } = await query(`${SELECT_USUARIO.replace('u.ativo,', 'u.ativo, u.ultimo_login,')} ORDER BY u.nome`);
  return { total: rows.length, usuarios: rows.map(usuarioJson) };
}

async function perfilExiste(id) {
  const { rows } = await query(`SELECT escopo, permissoes, sistema FROM ${S}.perfil WHERE id=$1`, [id]);
  if (!rows[0]) throw httpError(400, 'perfilId inexistente');
  return rows[0];
}

async function vendedorValido(nome) {
  if (nome == null || nome === '') return null;
  const { rows } = await query(
    `SELECT nome FROM portal_franqueado.vendedor WHERE franquia_id=$1 AND nome=$2`,
    [lockedFranquiaId(), nome],
  );
  if (!rows[0]) throw httpError(400, 'vendedor inexistente (veja GET /admin/vendedores)');
  return rows[0].nome;
}

async function criarUsuario(body, principal) {
  const nome = String(body?.nome ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const senha = String(body?.senha ?? '');
  if (!nome || !/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'nome e email válidos são obrigatórios');
  if (senha.length < 8) throw httpError(400, 'senha precisa de 8 caracteres ou mais');
  const perfil = await perfilExiste(Number(body.perfilId));
  if (!podeConceder(principal, perfil)) throw httpError(403, 'você não pode atribuir um perfil com permissões que não tem');
  const vendedor = await vendedorValido(body.vendedor);
  if (perfil.escopo === 'proprio' && !vendedor) {
    throw httpError(400, 'perfil de escopo próprio exige `vendedor` (conta sem vínculo não enxerga nada)');
  }
  try {
    const { rows } = await query(
      `INSERT INTO ${S}.usuario (nome,email,senha_hash,perfil_id,vendedor_nome)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [nome, email, await hashSenha(senha), Number(body.perfilId), vendedor],
    );
    return usuarioPorId(rows[0].id);
  } catch (e) {
    throw unico(e, 'já existe uma conta com esse email');
  }
}

async function usuarioPorId(id) {
  const { rows } = await query(
    `${SELECT_USUARIO.replace('u.ativo,', 'u.ativo, u.ultimo_login,')} WHERE u.id=$1`,
    [id],
  );
  if (!rows[0]) throw httpError(404, 'usuário não encontrado');
  return { usuario: usuarioJson(rows[0]) };
}

async function editarUsuario(id, body, principal) {
  const atual = (await query(`${SELECT_USUARIO} WHERE u.id=$1`, [id])).rows[0];
  if (!atual) throw httpError(404, 'usuário não encontrado');
  if (atual.sistema && !completo(principal)) throw httpError(403, 'só um admin pode alterar a conta de um admin');
  if (principal?.id === id && 'perfilId' in body) throw httpError(409, 'você não pode trocar o próprio perfil');
  const c = {};
  if ('nome' in body) {
    if (!String(body.nome).trim()) throw httpError(400, 'nome inválido');
    c.nome = String(body.nome).trim();
  }
  if ('email' in body) {
    if (!/^\S+@\S+\.\S+$/.test(String(body.email))) throw httpError(400, 'email inválido');
    c.email = String(body.email).trim().toLowerCase();
  }
  let escopo = atual.escopo;
  if ('perfilId' in body) {
    const novo = await perfilExiste(Number(body.perfilId));
    if (!podeConceder(principal, novo)) throw httpError(403, 'você não pode atribuir um perfil com permissões que não tem');
    escopo = novo.escopo;
    c.perfil_id = Number(body.perfilId);
  }
  let vendedor = atual.vendedor_nome;
  if ('vendedor' in body) {
    vendedor = await vendedorValido(body.vendedor);
    c.vendedor_nome = vendedor;
  }
  if (escopo === 'proprio' && !vendedor) {
    throw httpError(400, 'perfil de escopo próprio exige `vendedor`');
  }
  if ('ativo' in body) {
    if (typeof body.ativo !== 'boolean') throw httpError(400, 'ativo deve ser boolean');
    c.ativo = body.ativo;
  }
  if ('senha' in body) {
    if (String(body.senha).length < 8) throw httpError(400, 'senha precisa de 8 caracteres ou mais');
    c.senha_hash = await hashSenha(String(body.senha));
  }
  const chaves = Object.keys(c);
  if (!chaves.length) throw httpError(400, 'nenhum campo para alterar');

  // Nunca deixar o sistema sem um admin ativo.
  const deixaDeSerAdmin = atual.sistema && ((c.perfil_id && c.perfil_id !== Number(atual.perfil_id)) || c.ativo === false);
  if (deixaDeSerAdmin) {
    const { rows } = await query(
      `SELECT count(*)::int AS n FROM ${S}.usuario u JOIN ${S}.perfil p ON p.id=u.perfil_id
       WHERE p.sistema AND u.ativo AND u.id<>$1`,
      [id],
    );
    if (!rows[0].n) throw httpError(409, 'precisa sobrar ao menos um admin ativo');
  }
  if (principal?.id === id && c.ativo === false) throw httpError(409, 'você não pode desativar a própria conta');
  try {
    await query(
      `UPDATE ${S}.usuario SET ${chaves.map((k, i) => `${k}=$${i + 2}`).join(',')} WHERE id=$1`,
      [id, ...chaves.map((k) => c[k])],
    );
  } catch (e) {
    throw unico(e, 'já existe uma conta com esse email');
  }
  return usuarioPorId(id);
}

async function vendedoresDoFunil() {
  const { rows } = await query(
    `SELECT portal_id, nome FROM portal_franqueado.vendedor WHERE franquia_id=$1 ORDER BY nome`,
    [lockedFranquiaId()],
  );
  return { total: rows.length, vendedores: rows.map((r) => ({ portalId: r.portal_id, nome: r.nome })) };
}

/* --------------------------------------------------------------- despacho */

export const AUTH_ROTAS = [
  'POST /auth/login',
  'GET /auth/me',
  'POST /auth/senha',
  'GET /admin/permissoes',
  'GET /admin/vendedores',
  'GET /admin/perfis',
  'POST /admin/perfis',
  'PATCH /admin/perfis/:id',
  'DELETE /admin/perfis/:id',
  'GET /admin/usuarios',
  'POST /admin/usuarios',
  'PATCH /admin/usuarios/:id',
];

export const ehRotaAuth = (path) => path.startsWith('/auth/') || path.startsWith('/admin/');
export const ehLogin = (method, path) => method === 'POST' && path === '/auth/login';

/**
 * @param {object|null} principal null só para o login (rota pública)
 * @returns {Promise<object|null>} null = rota inexistente
 */
export async function handleAuth(method, path, principal, lerCorpo, ip) {
  await garantirSchema();
  if (ehLogin(method, path)) return login(await lerCorpo(), ip);
  if (path === '/auth/me' && method === 'GET') return { usuario: perfilPublico(principal) };
  if (path === '/auth/senha' && method === 'POST') return trocarSenha(principal, await lerCorpo());

  const admin = (perm) => {
    if (principal.permissoes !== '*' && !principal.permissoes.has(perm)) {
      throw httpError(403, `sem permissão: ${perm}`);
    }
  };
  if (path === '/admin/permissoes' && method === 'GET') {
    admin('perfis:admin');
    return { permissoes: Object.entries(PERMISSOES).map(([id, descricao]) => ({ id, descricao })) };
  }
  if (path === '/admin/vendedores' && method === 'GET') {
    admin('usuarios:admin');
    return vendedoresDoFunil();
  }
  let m = path.match(/^\/admin\/perfis(?:\/(\d+))?$/);
  if (m) {
    admin('perfis:admin');
    const id = m[1] ? Number(m[1]) : null;
    if (!id && method === 'GET') return perfis();
    if (!id && method === 'POST') return criarPerfil(await lerCorpo(), principal);
    if (id && method === 'PATCH') return editarPerfil(id, await lerCorpo(), principal);
    if (id && method === 'DELETE') return apagarPerfil(id);
    throw httpError(405, 'method not allowed');
  }
  m = path.match(/^\/admin\/usuarios(?:\/(\d+))?$/);
  if (m) {
    admin('usuarios:admin');
    const id = m[1] ? Number(m[1]) : null;
    if (!id && method === 'GET') return usuarios();
    if (!id && method === 'POST') return criarUsuario(await lerCorpo(), principal);
    if (id && method === 'GET') return usuarioPorId(id);
    if (id && method === 'PATCH') return editarUsuario(id, await lerCorpo(), principal);
    throw httpError(405, 'method not allowed');
  }
  return null;
}
