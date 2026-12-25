/**
 * Campanhas de e-mail para a base de leads (estrutura trazida de connectmax/email-marketing).
 *
 *   GET    /campanhas                     lista com progresso (até 1000)
 *   POST   /campanhas                     { nome, assunto?, html?, filtro? }
 *   GET|PATCH|DELETE /campanhas/:id       GET devolve o HTML; só rascunho é editado ou excluído
 *   POST   /campanhas/publico             { filtro } → quantos leads receberiam
 *   POST   /campanhas/:id/teste           { email } → envia uma amostra
 *   POST   /campanhas/:id/disparar        congela os destinatários e começa o envio
 *   POST   /campanhas/:id/pausar|retomar
 *   GET    /campanhas/:id/destinatarios   filtro=todos|abriram|nao_abriram|falharam, pagina
 *   GET|POST /campanhas/bloqueios         descadastrados (POST { emails })
 *   DELETE /campanhas/bloqueios?email=    libera um bloqueio manual
 *
 * Públicas (quem recebe o e-mail): GET|POST /e/u/:token (descadastro) e GET /e/o/:token.gif (abertura).
 *
 * filtro = { status?, origem?, busca? } sobre fornetech.lead; só entra lead com e-mail e não bloqueado.
 * No texto: {{nome}}, {{primeiro_nome}}, {{empresa}}; com reserva: {{primeiro_nome|tudo bem}}.
 *
 * Envio: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM (opcionais SMTP_TLS_REJECT_UNAUTHORIZED,
 * PUBLIC_BASE_URL, CAMPANHA_POR_SEGUNDO). Sem eles, dá para montar campanhas mas não enviar.
 *
 * Para voltar: tirar as rotas de src/index.js e rbac.js e o menu Campanhas; as tabelas
 * fornetech.campanha, campanha_envio e campanha_bloqueio podem ser removidas.
 *
 * Campanhas do sistema antigo (DB email_marketing): `node scripts/migrar-campanhas-email.mjs`.
 * Antes: a tela nova nascia vazia. Rollback da carga: DELETE FROM fornetech.campanha WHERE origem_email_id IS NOT NULL;
 */
import { randomUUID } from 'node:crypto';
import { query as consultar } from './db.js';
import { S, httpError, schemaUmaVez, texto, corpo } from './fin-util.js';
import { garantirSchema as garantirLeads, normEmail, STATUS as STATUS_LEAD } from './leads.js';

const DDL = `
CREATE TABLE IF NOT EXISTS ${S}.campanha (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  assunto TEXT NOT NULL DEFAULT '',
  html TEXT NOT NULL DEFAULT '',
  filtro JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','enviando','pausada','enviada')),
  iniciada_em TIMESTAMPTZ,
  concluida_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  origem_email_id BIGINT UNIQUE
);
ALTER TABLE ${S}.campanha ADD COLUMN IF NOT EXISTS origem_email_id BIGINT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_campanha_origem_email ON ${S}.campanha (origem_email_id);
CREATE TABLE IF NOT EXISTS ${S}.campanha_envio (
  id BIGSERIAL PRIMARY KEY,
  campanha_id BIGINT NOT NULL REFERENCES ${S}.campanha(id) ON DELETE CASCADE,
  lead_id BIGINT,
  token TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  nome TEXT,
  empresa TEXT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','enviando','enviado','falhou','pulado')),
  tentativas INTEGER NOT NULL DEFAULT 0,
  proxima_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  travado_em TIMESTAMPTZ,
  erro TEXT,
  enviado_em TIMESTAMPTZ,
  aberto_em TIMESTAMPTZ,
  aberturas INTEGER NOT NULL DEFAULT 0,
  UNIQUE (campanha_id, email)
);
CREATE INDEX IF NOT EXISTS idx_campanha_envio_fila ON ${S}.campanha_envio (proxima_em) WHERE status = 'pendente';
CREATE TABLE IF NOT EXISTS ${S}.campanha_bloqueio (
  email TEXT PRIMARY KEY,
  motivo TEXT NOT NULL DEFAULT 'manual',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;
const schemaPadrao = schemaUmaVez(DDL, undefined);
const prontoPadrao = async () => {
  await garantirLeads();
  await schemaPadrao();
};

/* ---------------------------------------------------------------- e-mail */

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function personalizar(modelo, lead, { html = false } = {}) {
  const nome = texto(lead.nome) ?? '';
  const valores = { nome, primeiro_nome: nome.split(/\s+/)[0] ?? '', empresa: texto(lead.empresa) ?? '' };
  return String(modelo).replace(/\{\{\s*(nome|primeiro_nome|empresa)\s*(?:\|([^}]*))?\}\}/gi, (_, chave, reserva) => {
    const v = valores[chave.toLowerCase()] || (reserva ?? '').trim();
    return html ? esc(v) : v;
  });
}

const paraTexto = (html) =>
  html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<br\s*\/?>|<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** Corpo personalizado + rodapé de descadastro + pixel de abertura + List-Unsubscribe (RFC 8058). */
export function montarMensagem({ token, email, nome, empresa }, { assunto, html }, { from, base }) {
  const sair = `${base}/e/u/${token}`;
  const corpoHtml = personalizar(html, { nome, empresa }, { html: true });
  const fim = `<div style="margin-top:32px;padding-top:16px;border-top:1px solid #DADEE7;font:12px/1.5 Arial,sans-serif;color:#5A6377">Você recebeu este e-mail da Fornetech. <a href="${esc(sair)}" style="color:#0057F2">Não quero mais receber</a>.</div>
<img src="${esc(`${base}/e/o/${token}.gif`)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0">`;
  const dominio = from.match(/@([^>\s]+)/)?.[1] ?? 'fornetech.local';
  return {
    from,
    to: email,
    subject: personalizar(assunto, { nome, empresa }),
    html: /<\/body>/i.test(corpoHtml) ? corpoHtml.replace(/<\/body>/i, () => `${fim}</body>`) : `${corpoHtml}\n${fim}`,
    text: `${paraTexto(corpoHtml)}\n\n—\nPara não receber mais: ${sair}`,
    messageId: `<${token}@${dominio}>`,
    headers: { 'List-Unsubscribe': `<${sair}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

export function configEnvio(env = process.env) {
  if (!env.SMTP_HOST || !env.MAIL_FROM) return null;
  return {
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT || 587),
    secure: env.SMTP_SECURE === 'true',
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? '' } : undefined,
    tls: { rejectUnauthorized: env.SMTP_TLS_REJECT_UNAUTHORIZED !== 'false' },
    from: env.MAIL_FROM,
    base: (env.PUBLIC_BASE_URL || 'https://connect-max-api.laerciogermano.com').replace(/\/$/, ''),
    porSegundo: Math.min(10, Math.max(0.1, Number(env.CAMPANHA_POR_SEGUNDO) || 1)),
  };
}

let transporte = null;
async function enviarSmtp(mensagem) {
  if (!transporte) {
    const { from, base, porSegundo, ...smtp } = configEnvio();
    // import tardio: o servidor sobe mesmo se a dependência ainda não foi instalada
    const { default: nodemailer } = await import('nodemailer');
    transporte = nodemailer.createTransport({ ...smtp, connectionTimeout: 15_000, socketTimeout: 30_000 });
  }
  await transporte.sendMail(mensagem);
}

const padrao = () => ({ query: consultar, pronto: prontoPadrao, enviar: enviarSmtp, envio: configEnvio() });

/* ------------------------------------------------------------------ fila */

const MAX_TENTATIVAS = 3;

/** Envia uma entrega pronta. Devolve false quando não há o que fazer. */
export async function processarUm(deps = padrao()) {
  const { query, enviar, envio } = deps;
  // trava órfã (processo caiu no meio): volta para a fila
  await query(`UPDATE ${S}.campanha_envio SET status='pendente', travado_em=NULL WHERE status='enviando' AND travado_em < now() - interval '5 minutes'`);
  const { rows } = await query(
    `UPDATE ${S}.campanha_envio e SET status='enviando', travado_em=now(), tentativas=e.tentativas+1
       FROM ${S}.campanha c
      WHERE c.id = e.campanha_id AND e.id = (
        SELECT x.id FROM ${S}.campanha_envio x JOIN ${S}.campanha y ON y.id = x.campanha_id
         WHERE x.status='pendente' AND x.proxima_em <= now() AND y.status='enviando'
         ORDER BY x.proxima_em, x.id LIMIT 1 FOR UPDATE OF x SKIP LOCKED)
      RETURNING e.id, e.token, e.email, e.nome, e.empresa, e.lead_id, e.tentativas, c.assunto, c.html`,
  );
  const e = rows[0];
  if (e) {
    const bloqueado = (await query(`SELECT 1 FROM ${S}.campanha_bloqueio WHERE email=$1`, [e.email])).rows.length;
    if (bloqueado) {
      await query(`UPDATE ${S}.campanha_envio SET status='pulado', travado_em=NULL, erro='Descadastrado antes do envio' WHERE id=$1`, [e.id]);
    } else {
      try {
        await enviar(montarMensagem(e, e, envio));
        await query(`UPDATE ${S}.campanha_envio SET status='enviado', enviado_em=now(), travado_em=NULL, erro=NULL WHERE id=$1`, [e.id]);
        if (e.lead_id) await query(`UPDATE ${S}.lead SET status='contatado', atualizado_em=now() WHERE id=$1 AND status='novo'`, [e.lead_id]);
      } catch (err) {
        const desiste = err.responseCode >= 500 || e.tentativas >= MAX_TENTATIVAS;
        await query(
          `UPDATE ${S}.campanha_envio SET status=$2, travado_em=NULL, erro=$3, proxima_em = now() + make_interval(secs => $4) WHERE id=$1`,
          [e.id, desiste ? 'falhou' : 'pendente', String(err.message ?? err).slice(0, 500), desiste ? 0 : 60 * 2 ** (e.tentativas - 1)],
        );
      }
    }
  }
  await query(
    `UPDATE ${S}.campanha c SET status='enviada', concluida_em=now() WHERE c.status='enviando'
       AND NOT EXISTS (SELECT 1 FROM ${S}.campanha_envio e WHERE e.campanha_id=c.id AND e.status IN ('pendente','enviando'))`,
  );
  return Boolean(e);
}

export function iniciarEnvio() {
  const envio = configEnvio();
  if (!envio) return console.log('campanhas: envio desligado (sem SMTP_HOST/MAIL_FROM)');
  const passo = async () => {
    let espera = 5000;
    try {
      await prontoPadrao();
      if (await processarUm()) espera = 1000 / envio.porSegundo;
    } catch (err) {
      console.error('campanhas:', err.message);
      espera = 30_000;
    }
    setTimeout(passo, espera).unref();
  };
  setTimeout(passo, 3000).unref();
}

/* ------------------------------------------------------------------ rotas */

function lerFiltro(f = {}) {
  const out = {};
  if (texto(f.status)) {
    if (!STATUS_LEAD.includes(f.status)) throw httpError(400, `status deve ser um de: ${STATUS_LEAD.join(', ')}`);
    out.status = f.status;
  }
  if (texto(f.origem)) out.origem = texto(f.origem);
  if (texto(f.busca)) out.busca = texto(f.busca);
  return out;
}

/** WHERE sobre fornetech.lead (alias l) a partir do filtro. */
function publico(filtro, p = []) {
  const w = ['l.email IS NOT NULL', `NOT EXISTS (SELECT 1 FROM ${S}.campanha_bloqueio b WHERE b.email = l.email)`];
  if (filtro.status) w.push(`l.status = $${p.push(filtro.status)}`);
  if (filtro.origem) w.push(`l.origem = $${p.push(filtro.origem)}`);
  if (filtro.busca) {
    const n = p.push(`%${filtro.busca}%`);
    w.push(`(l.nome ILIKE $${n} OR l.empresa ILIKE $${n} OR l.cargo ILIKE $${n} OR l.email ILIKE $${n})`);
  }
  return { where: w.join(' AND '), p };
}

const SELECT = `
  SELECT c.*, p.* FROM ${S}.campanha c
  LEFT JOIN LATERAL (
    SELECT count(*)::int total,
           count(*) FILTER (WHERE status IN ('pendente','enviando'))::int pendentes,
           count(*) FILTER (WHERE status='enviado')::int enviados,
           count(*) FILTER (WHERE status='falhou')::int falhas,
           count(*) FILTER (WHERE status='pulado')::int pulados,
           count(*) FILTER (WHERE aberto_em IS NOT NULL)::int abertos
      FROM ${S}.campanha_envio e WHERE e.campanha_id = c.id
  ) p ON true`;

const json = (r, comHtml) => ({
  id: Number(r.id),
  nome: r.nome,
  assunto: r.assunto,
  ...(comHtml ? { html: r.html } : {}),
  filtro: r.filtro ?? {},
  status: r.status,
  progresso: { total: r.total, pendentes: r.pendentes, enviados: r.enviados, falhas: r.falhas, pulados: r.pulados, abertos: r.abertos },
  criadoEm: r.criado_em,
  iniciadaEm: r.iniciada_em,
  concluidaEm: r.concluida_em,
  origemEmailId: r.origem_email_id != null ? Number(r.origem_email_id) : null,
});

function campos(b) {
  corpo(b);
  const o = {};
  if ('nome' in b) {
    o.nome = texto(b.nome)?.slice(0, 120);
    if (!o.nome) throw httpError(400, 'informe o nome');
  }
  if ('assunto' in b) o.assunto = String(b.assunto ?? '').trim().slice(0, 200);
  if ('html' in b) {
    o.html = String(b.html ?? '');
    if (o.html.length > 200_000) throw httpError(413, 'conteúdo acima de 200 mil caracteres');
  }
  if ('filtro' in b) o.filtro = JSON.stringify(lerFiltro(b.filtro ?? {}));
  return o;
}

export const CAMPANHAS_ROTAS = [
  'GET /campanhas', 'POST /campanhas', 'GET /campanhas/:id', 'PATCH /campanhas/:id', 'DELETE /campanhas/:id',
  'POST /campanhas/publico', 'POST /campanhas/:id/teste', 'POST /campanhas/:id/disparar', 'POST /campanhas/:id/pausar',
  'POST /campanhas/:id/retomar', 'GET /campanhas/:id/destinatarios', 'GET /campanhas/bloqueios', 'POST /campanhas/bloqueios',
  'DELETE /campanhas/bloqueios',
];
export const ehRotaCampanhas = (p) => p === '/campanhas' || p.startsWith('/campanhas/');

export async function handleCampanhas(method, path, q, lerCorpo, deps = padrao()) {
  const { query, pronto, enviar, envio } = deps;
  await pronto();
  const [a, b, sobra] = path.split('/').filter(Boolean).slice(1);
  if (sobra) return null;
  const buscar = async (id) => {
    const { rows } = await query(`${SELECT} WHERE c.id=$1`, [id]);
    if (!rows[0]) throw httpError(404, 'campanha não encontrada');
    return rows[0];
  };
  const naoMetodo = () => httpError(405, 'method not allowed');

  if (!a) {
    if (method === 'GET') {
      const { rows } = await query(`${SELECT} ORDER BY c.id DESC LIMIT 1000`);
      const base = await query(`SELECT count(*)::int n, count(DISTINCT origem)::int o FROM ${S}.lead l WHERE ${publico({}).where}`);
      const origens = await query(`SELECT DISTINCT origem FROM ${S}.lead WHERE email IS NOT NULL AND origem IS NOT NULL ORDER BY 1`);
      return {
        envioConfigurado: Boolean(envio),
        remetente: envio?.from ?? null,
        leadsComEmail: base.rows[0].n,
        origens: origens.rows.map((r) => r.origem),
        statusLead: STATUS_LEAD,
        campanhas: rows.map((r) => json(r, false)),
      };
    }
    if (method === 'POST') {
      const o = campos(await lerCorpo());
      if (!o.nome) throw httpError(400, 'informe o nome');
      const k = Object.keys(o);
      const { rows } = await query(`INSERT INTO ${S}.campanha (${k.join(',')}) VALUES (${k.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id`, k.map((x) => o[x]));
      return { campanha: json(await buscar(rows[0].id), true) };
    }
    throw naoMetodo();
  }

  if (a === 'publico' && !b) {
    if (method !== 'POST') throw naoMetodo();
    const { where, p } = publico(lerFiltro((await lerCorpo()).filtro ?? {}));
    const { rows } = await query(`SELECT count(*)::int n FROM ${S}.lead l WHERE ${where}`, p);
    const amostra = await query(`SELECT nome, empresa, email FROM ${S}.lead l WHERE ${where} ORDER BY l.id DESC LIMIT 5`, p);
    return { total: rows[0].n, amostra: amostra.rows };
  }

  if (a === 'bloqueios' && !b) {
    if (method === 'GET') {
      const { rows } = await query(`SELECT email, motivo, criado_em FROM ${S}.campanha_bloqueio ORDER BY criado_em DESC LIMIT 500`);
      return { bloqueios: rows };
    }
    if (method === 'POST') {
      const bruto = (await lerCorpo()).emails;
      const emails = [...new Set((Array.isArray(bruto) ? bruto : String(bruto ?? '').split(/[\s,;]+/)).map(normEmail).filter(Boolean))];
      if (!emails.length) throw httpError(400, 'informe ao menos um e-mail válido');
      await query(`INSERT INTO ${S}.campanha_bloqueio (email) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING`, [emails]);
      return { bloqueados: emails.length };
    }
    if (method === 'DELETE') {
      // quem pediu para sair não é reativado pelo operador
      const { rows } = await query(`DELETE FROM ${S}.campanha_bloqueio WHERE email=$1 AND motivo='manual' RETURNING email`, [normEmail(q.email)]);
      if (!rows[0]) throw httpError(409, 'só bloqueio manual pode ser removido');
      return { removido: rows[0].email };
    }
    throw naoMetodo();
  }

  if (!/^\d+$/.test(a)) return null;
  const c = await buscar(a);

  if (!b) {
    if (method === 'GET') return { campanha: json(c, true) };
    if (c.status !== 'rascunho') throw httpError(409, 'campanha já disparada não pode ser alterada');
    if (method === 'PATCH') {
      const o = campos(await lerCorpo());
      const k = Object.keys(o);
      if (k.length) await query(`UPDATE ${S}.campanha SET ${k.map((x, i) => `${x}=$${i + 2}`).join(',')} WHERE id=$1`, [a, ...k.map((x) => o[x])]);
      return { campanha: json(await buscar(a), true) };
    }
    if (method === 'DELETE') {
      await query(`DELETE FROM ${S}.campanha WHERE id=$1 AND status='rascunho'`, [a]);
      return { excluida: Number(a) };
    }
    throw naoMetodo();
  }

  if (b === 'destinatarios') {
    if (method !== 'GET') throw naoMetodo();
    const filtros = { todos: '', abriram: 'AND aberto_em IS NOT NULL', nao_abriram: "AND status='enviado' AND aberto_em IS NULL", falharam: "AND status='falhou'" };
    const onde = `WHERE campanha_id=$1 ${filtros[q.filtro] ?? ''}`;
    const pagina = Math.max(1, Math.trunc(Number(q.pagina)) || 1);
    const total = (await query(`SELECT count(*)::int n FROM ${S}.campanha_envio ${onde}`, [a])).rows[0].n;
    const { rows } = await query(
      `SELECT email, nome, empresa, status, erro, enviado_em AS "enviadoEm", aberto_em AS "abertoEm", aberturas
         FROM ${S}.campanha_envio ${onde} ORDER BY aberto_em DESC NULLS LAST, email LIMIT 50 OFFSET $2`,
      [a, (pagina - 1) * 50],
    );
    return { total, pagina, totalPaginas: Math.max(1, Math.ceil(total / 50)), destinatarios: rows };
  }

  if (method !== 'POST') throw naoMetodo();

  if (b === 'pausar' || b === 'retomar') {
    const [de, para] = b === 'pausar' ? ['enviando', 'pausada'] : ['pausada', 'enviando'];
    if (c.status !== de) throw httpError(409, `a campanha não está ${de}`);
    await query(`UPDATE ${S}.campanha SET status=$2 WHERE id=$1`, [a, para]);
    return { campanha: json(await buscar(a), false) };
  }

  if (b !== 'teste' && b !== 'disparar') return null;
  if (!c.assunto.trim() || !c.html.trim()) throw httpError(400, 'preencha o assunto e o conteúdo antes de enviar');
  if (!envio) throw httpError(503, 'envio de e-mail não configurado no servidor (SMTP_HOST e MAIL_FROM)');

  if (b === 'teste') {
    const email = normEmail((await lerCorpo()).email);
    if (!email) throw httpError(400, 'e-mail de teste inválido');
    const amostra = { token: `teste-${randomUUID()}`, email, nome: 'Maria Exemplo', empresa: 'Empresa Exemplo' };
    try {
      await enviar(montarMensagem(amostra, { assunto: `[TESTE] ${c.assunto}`, html: c.html }, envio));
    } catch (err) {
      throw httpError(502, `o servidor de e-mail recusou: ${String(err.message).slice(0, 200)}`);
    }
    return { enviado: email };
  }

  if (c.status !== 'rascunho') throw httpError(409, 'esta campanha já foi disparada');
  const { where, p } = publico(c.filtro ?? {}, [a]);
  // um comando só: ou a campanha muda de estado com os destinatários, ou nada acontece
  const { rows } = await query(
    `WITH alvo AS (
       SELECT DISTINCT ON (l.email) l.id, l.email, l.nome, l.empresa FROM ${S}.lead l WHERE ${where} ORDER BY l.email, l.id
     ), camp AS (
       UPDATE ${S}.campanha SET status='enviando', iniciada_em=now()
        WHERE id=$1 AND status='rascunho' AND EXISTS (SELECT 1 FROM alvo) RETURNING id
     )
     INSERT INTO ${S}.campanha_envio (campanha_id, lead_id, email, nome, empresa)
     SELECT camp.id, alvo.id, alvo.email, alvo.nome, alvo.empresa FROM camp, alvo
     ON CONFLICT (campanha_id, email) DO NOTHING RETURNING id`,
    p,
  );
  if (!rows.length) throw httpError(400, 'nenhum lead com e-mail apto neste filtro');
  return { destinatarios: rows.length, campanha: json(await buscar(a), false) };
}

/* --------------------------------------------------------- rotas públicas */

const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const pagina = (titulo, corpoHtml) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo} · Fornetech</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F3F5F9;font:16px/1.55 system-ui,sans-serif}main{background:#fff;border:1px solid #DADEE7;border-radius:12px;padding:32px;max-width:420px;margin:16px}h1{font-size:1.25rem;margin:0 0 8px}button{font:inherit;font-weight:600;background:#0057F2;color:#fff;border:0;border-radius:8px;padding:10px 18px;cursor:pointer}</style></head><body><main>${corpoHtml}</main></body></html>`;

export const ehRotaEmailPublica = (p) => /^\/e\/(u\/[\w-]+|o\/[\w-]+\.gif)$/.test(p);

/** @returns {{status:number, tipo:string, corpo:string|Buffer}} */
export async function handleEmailPublico(method, path, deps = padrao()) {
  const { query, pronto } = deps;
  const [, , tipo, resto] = path.split('/');
  const token = resto.replace(/\.gif$/, '');
  if (tipo === 'o') {
    if (method === 'GET' && !token.startsWith('teste-')) {
      try {
        await pronto();
        await query(`UPDATE ${S}.campanha_envio SET aberto_em=COALESCE(aberto_em, now()), aberturas=aberturas+1 WHERE token=$1`, [token]);
      } catch (err) {
        console.error(err);
      }
    }
    return { status: 200, tipo: 'image/gif', corpo: PIXEL };
  }
  await pronto();
  const email = (await query(`SELECT email FROM ${S}.campanha_envio WHERE token=$1`, [token])).rows[0]?.email;
  const html = 'text/html; charset=utf-8';
  if (!email) return { status: 404, tipo: html, corpo: pagina('Link inválido', '<h1>Link inválido</h1><p>Este link de descadastro não existe.</p>') };
  // GET só confirma: verificador de link não pode descadastrar ninguém
  if (method !== 'POST') {
    return { status: 200, tipo: html, corpo: pagina('Descadastrar', '<h1>Parar de receber e-mails?</h1><p>Você não vai mais receber campanhas da Fornetech neste endereço.</p><form method="post"><button type="submit">Descadastrar</button></form>') };
  }
  await query(`INSERT INTO ${S}.campanha_bloqueio (email, motivo) VALUES ($1,'descadastro') ON CONFLICT (email) DO UPDATE SET motivo='descadastro'`, [email]);
  return { status: 200, tipo: html, corpo: pagina('Descadastrado', '<h1>Pronto</h1><p>Você não vai mais receber nossas campanhas.</p>') };
}
