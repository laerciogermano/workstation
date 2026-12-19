/**
 * Leads (Trello #31): contatos de prospecção com telefone, e-mail, LinkedIn ou combinação.
 *
 *   GET    /leads                busca, status, origem, conta, tem=email|telefone|ambos|linkedin|mensagem, pagina, limite
 *   GET    /leads/resumo         totais por status, origem, contato e conta LinkedIn
 *   POST   /leads                um lead: { nome?, empresa?, cargo?, telefone?, email?, linkedin?, origem?, status?, observacao?, contas?:[{conta,status?,conectadoEm?}] }
 *   POST   /leads/importar       { leads:[…] } ou { csv }
 *   GET|PATCH|DELETE /leads/:id
 *
 * Precisa de ao menos um: telefone, e-mail ou LinkedIn. URL vira https://www.linkedin.com/in/<slug>.
 * Repetir LinkedIn, telefone ou e-mail não duplica: a importação só completa o que faltava e acrescenta contas.
 * Conta com status `conectado` = essa conta pode mandar mensagem no LinkedIn.
 * Resposta da importação: { novos, atualizados, ignorados, erros:[{linha,motivo}] }.
 *
 * Antes: só telefone ou e-mail; LinkedIn e rastreio por conta não existiam.
 * Caminho inverso: restaurar este arquivo no commit anterior; DROP TABLE fornetech.lead_linkedin_conta;
 * ALTER TABLE fornetech.lead DROP COLUMN linkedin; voltar CHECK (telefone IS NOT NULL OR email IS NOT NULL).
 */
import { query } from './db.js';
import { S, httpError, schemaUmaVez, texto, corpo, atualizar, apagar, num, pagina } from './fin-util.js';

export const garantirSchema = schemaUmaVez(`
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.lead (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT,
  empresa TEXT,
  cargo TEXT,
  telefone TEXT,
  email TEXT,
  origem TEXT,
  status TEXT NOT NULL DEFAULT 'novo',
  observacao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT lead_contato CHECK (telefone IS NOT NULL OR email IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_lead_email ON ${S}.lead (email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_lead_telefone ON ${S}.lead (telefone) WHERE telefone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_lead_status ON ${S}.lead (status);
`, async () => {
  await query(`ALTER TABLE ${S}.lead ADD COLUMN IF NOT EXISTS linkedin TEXT`);
  await query(`ALTER TABLE ${S}.lead DROP CONSTRAINT IF EXISTS lead_contato`);
  await query(`ALTER TABLE ${S}.lead ADD CONSTRAINT lead_contato CHECK (telefone IS NOT NULL OR email IS NOT NULL OR linkedin IS NOT NULL)`);
  await query(`CREATE UNIQUE INDEX IF NOT EXISTS uq_lead_linkedin ON ${S}.lead (linkedin) WHERE linkedin IS NOT NULL`);
  await query(`
CREATE TABLE IF NOT EXISTS ${S}.lead_linkedin_conta (
  lead_id BIGINT NOT NULL REFERENCES ${S}.lead(id) ON DELETE CASCADE,
  conta TEXT NOT NULL,
  conta_nome TEXT,
  conta_email TEXT,
  perfil_conta TEXT,
  status TEXT NOT NULL DEFAULT 'conectado',
  conectado_em DATE,
  PRIMARY KEY (lead_id, conta)
)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_llc_conta ON ${S}.lead_linkedin_conta (conta)`);
});

export const STATUS = ['novo', 'contatado', 'respondeu', 'reuniao', 'ganho', 'perdido'];
const CONTA_STATUS = ['conectado', 'convite'];

export function normTelefone(v) {
  let d = String(v ?? '').replace(/\D/g, '');
  if (!d) return null;
  d = d.replace(/^0+/, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d.length >= 12 && d.length <= 13 && d.startsWith('55') ? d : d.length >= 8 ? d : null;
}
export function normEmail(v) {
  const e = String(v ?? '').trim().toLowerCase().replace(/^mailto:/, '');
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}
export function normLinkedin(v) {
  let s = String(v ?? '').trim();
  if (!s) return null;
  s = s.replace(/^\/+/, '');
  if (!/^https?:\/\//i.test(s)) {
    if (/^(www\.)?linkedin\.com\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
    else if (/^in\//i.test(s)) s = 'https://www.linkedin.com/' + s;
    else if (/^[A-Za-z0-9._%\-À-ÿ]+$/.test(s)) s = 'https://www.linkedin.com/in/' + s;
  }
  try {
    const u = new URL(s);
    if (!/(^|\.)linkedin\.com$/i.test(u.hostname)) return null;
    const m = u.pathname.match(/\/in\/([^/?#]+)/i);
    if (!m) return null;
    const slug = decodeURIComponent(m[1]).replace(/\/+$/, '').toLowerCase();
    if (!slug) return null;
    return 'https://www.linkedin.com/in/' + slug;
  } catch {
    return null;
  }
}

function contatoDe(r) {
  const bits = [r.telefone && 'telefone', r.email && 'email', r.linkedin && 'linkedin'].filter(Boolean);
  return bits.length === 3 ? 'todos' : bits.length === 2 ? bits.join('+') : bits[0] || null;
}

const jsonConta = (c) => ({
  conta: c.conta, nome: c.conta_nome, email: c.conta_email, perfil: c.perfil_conta,
  status: c.status, conectadoEm: !c.conectado_em ? null : (c.conectado_em instanceof Date ? `${c.conectado_em.getUTCFullYear()}-${String(c.conectado_em.getUTCMonth() + 1).padStart(2, '0')}-${String(c.conectado_em.getUTCDate()).padStart(2, '0')}` : String(c.conectado_em).slice(0, 10)),
  podeMensagem: c.status === 'conectado',
});

const json = (r, contas = []) => ({
  id: Number(r.id), nome: r.nome, empresa: r.empresa, cargo: r.cargo, telefone: r.telefone, email: r.email,
  linkedin: r.linkedin, contato: contatoDe(r), origem: r.origem, status: r.status, observacao: r.observacao,
  contas, podeMensagem: contas.some((c) => c.podeMensagem),
  criadoEm: r.criado_em ? new Date(r.criado_em).toISOString() : null,
});

function contasDoBody(b) {
  const raw = Array.isArray(b.contas) ? b.contas : b.conta ? [{ conta: b.conta, status: b.contaStatus || b.statusConta, conectadoEm: b.conectadoEm || b.conectado_em, nome: b.contaNome, email: b.contaEmail, perfil: b.perfilConta }] : [];
  const out = [];
  for (const c of raw) {
    const conta = texto(typeof c === 'string' ? c : c.conta);
    if (!conta) continue;
    const status = texto(typeof c === 'string' ? 'conectado' : c.status) || 'conectado';
    if (!CONTA_STATUS.includes(status)) throw httpError(400, `status da conta deve ser um de: ${CONTA_STATUS.join(', ')}`);
    const conectadoEm = typeof c === 'string' ? null : texto(c.conectadoEm || c.conectado_em);
    out.push({
      conta,
      conta_nome: typeof c === 'string' ? null : texto(c.nome || c.contaNome),
      conta_email: typeof c === 'string' ? null : normEmail(c.email || c.contaEmail),
      perfil_conta: typeof c === 'string' ? null : normLinkedin(c.perfil || c.perfilConta) || texto(c.perfil || c.perfilConta),
      status,
      conectado_em: conectadoEm && /^\d{4}-\d{2}-\d{2}/.test(conectadoEm) ? conectadoEm.slice(0, 10) : parseDataLi(conectadoEm),
    });
  }
  return out;
}

function parseDataLi(v) {
  if (!v) return null;
  const m = String(v).match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (!m) return /^\d{4}-\d{2}-\d{2}/.test(v) ? String(v).slice(0, 10) : null;
  const meses = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
  const mes = meses[m[2].toLowerCase()];
  return mes ? `${m[3]}-${mes}-${m[1].padStart(2, '0')}` : null;
}

function campos(b, criar) {
  corpo(b);
  const o = {};
  for (const k of ['nome', 'empresa', 'cargo', 'origem', 'observacao']) if (k in b) o[k] = texto(b[k]);
  if ('telefone' in b) {
    o.telefone = normTelefone(b.telefone);
    if (texto(b.telefone) && !o.telefone) throw httpError(400, 'telefone inválido');
  }
  if ('email' in b) {
    o.email = normEmail(b.email);
    if (texto(b.email) && !o.email) throw httpError(400, 'e-mail inválido');
  }
  if ('linkedin' in b || 'url' in b) {
    const bruto = 'linkedin' in b ? b.linkedin : b.url;
    o.linkedin = normLinkedin(bruto);
    if (texto(bruto) && !o.linkedin) throw httpError(400, 'linkedin inválido');
  }
  if ('status' in b) {
    if (!STATUS.includes(b.status)) throw httpError(400, `status deve ser um de: ${STATUS.join(', ')}`);
    o.status = b.status;
  }
  if (criar && !o.telefone && !o.email && !o.linkedin) throw httpError(400, 'informe telefone, e-mail ou linkedin');
  return o;
}

async function contasDe(ids) {
  const map = new Map(ids.map((id) => [Number(id), []]));
  if (!ids.length) return map;
  const { rows } = await query(
    `SELECT * FROM ${S}.lead_linkedin_conta WHERE lead_id = ANY($1::bigint[]) ORDER BY conta`,
    [ids],
  );
  for (const r of rows) map.get(Number(r.lead_id))?.push(jsonConta(r));
  return map;
}

async function gravarContas(leadId, contas) {
  for (const c of contas) {
    await query(
      `INSERT INTO ${S}.lead_linkedin_conta (lead_id, conta, conta_nome, conta_email, perfil_conta, status, conectado_em)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (lead_id, conta) DO UPDATE SET
         conta_nome = COALESCE(EXCLUDED.conta_nome, ${S}.lead_linkedin_conta.conta_nome),
         conta_email = COALESCE(EXCLUDED.conta_email, ${S}.lead_linkedin_conta.conta_email),
         perfil_conta = COALESCE(EXCLUDED.perfil_conta, ${S}.lead_linkedin_conta.perfil_conta),
         status = CASE WHEN ${S}.lead_linkedin_conta.status = 'conectado' THEN 'conectado' ELSE EXCLUDED.status END,
         conectado_em = COALESCE(${S}.lead_linkedin_conta.conectado_em, EXCLUDED.conectado_em)`,
      [leadId, c.conta, c.conta_nome, c.conta_email, c.perfil_conta, c.status, c.conectado_em],
    );
  }
}

async function acharExistente(c) {
  const { rows } = await query(
    `SELECT * FROM ${S}.lead
     WHERE ($1::text IS NOT NULL AND linkedin=$1)
        OR ($2::text IS NOT NULL AND telefone=$2)
        OR ($3::text IS NOT NULL AND email=$3)
     LIMIT 3`,
    [c.linkedin ?? null, c.telefone ?? null, c.email ?? null],
  );
  const ids = [...new Set(rows.map((r) => r.id))];
  return { rows, conflito: ids.length > 1 };
}

/* ---------- CSV ---------- */
export function lerCsv(textoCsv) {
  const t = String(textoCsv).replace(/^\uFEFF/, '');
  const linhasBrutas = t.split(/\r?\n/);
  let inicio = 0;
  for (let i = 0; i < Math.min(linhasBrutas.length, 12); i++) {
    const h = linhasBrutas[i].toLowerCase();
    if (h.includes('first name') || h.includes('nome') || /(^|,)url(,|$)/.test(h) || h.includes('linkedin')) {
      inicio = i;
      break;
    }
  }
  const t2 = linhasBrutas.slice(inicio).join('\n');
  const sep = (t2.split('\n')[0].match(/;/g) || []).length > (t2.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const linhas = [];
  let l = [], c = '', asp = false;
  for (let i = 0; i < t2.length; i++) {
    const ch = t2[i];
    if (asp) { if (ch === '"') { if (t2[i + 1] === '"') { c += '"'; i++; } else asp = false; } else c += ch; }
    else if (ch === '"') asp = true;
    else if (ch === sep) { l.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t2[i + 1] === '\n') i++; l.push(c); c = ''; if (l.some((x) => x.trim())) linhas.push(l); l = []; }
    else c += ch;
  }
  l.push(c); if (l.some((x) => x.trim())) linhas.push(l);
  if (linhas.length < 2) return [];
  const sem = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  const mapa = {
    nome: 'nome', name: 'nome', firstname: 'primeiro', lastname: 'sobrenome',
    empresa: 'empresa', company: 'empresa', cargo: 'cargo', titulo: 'cargo', position: 'cargo',
    telefone: 'telefone', celular: 'telefone', whatsapp: 'telefone', fone: 'telefone', phone: 'telefone',
    email: 'email', emails: 'email', emailaddress: 'email',
    linkedin: 'linkedin', url: 'linkedin', perfil: 'linkedin',
    origem: 'origem', fonte: 'origem', status: 'status', observacao: 'observacao', obs: 'observacao',
    conta: 'conta', connectedon: 'conectadoEm',
  };
  const cols = linhas[0].map((h) => mapa[sem(h)] ?? null);
  return linhas.slice(1).map((r) => {
    const o = {};
    cols.forEach((k, i) => { if (k && (r[i] ?? '').trim() && !o[k]) o[k] = r[i].trim(); });
    if (!o.nome && (o.primeiro || o.sobrenome)) o.nome = [o.primeiro, o.sobrenome].filter(Boolean).join(' ');
    delete o.primeiro; delete o.sobrenome;
    return o;
  });
}

async function importar(body) {
  corpo(body);
  const lista = Array.isArray(body.leads) ? body.leads : typeof body.csv === 'string' ? lerCsv(body.csv) : null;
  if (!lista) throw httpError(400, 'envie { leads:[…] } ou { csv }');
  if (lista.length > 20000) throw httpError(413, 'máximo de 20000 leads por envio');
  const origem = texto(body.origem);
  const contaPadrao = texto(body.conta);
  let novos = 0, atualizados = 0, ignorados = 0;
  const erros = [];
  for (const [i, bruto] of lista.entries()) {
    try {
      const b = { ...bruto };
      if (origem && !b.origem) b.origem = origem;
      if (contaPadrao && !b.conta && !b.contas) b.conta = contaPadrao;
      if (b.status) b.status = String(b.status).toLowerCase();
      if (!STATUS.includes(b.status)) delete b.status;
      if ('telefone' in b && !normTelefone(b.telefone)) delete b.telefone;
      if ('email' in b && !normEmail(b.email)) delete b.email;
      if (('linkedin' in b || 'url' in b) && !normLinkedin(b.linkedin || b.url)) { delete b.linkedin; delete b.url; }
      const c = campos(b, true);
      const contas = contasDoBody(b);
      const { rows: ex, conflito } = await acharExistente(c);
      if (conflito) { ignorados++; erros.push({ linha: i + 1, motivo: 'linkedin, telefone e e-mail pertencem a leads diferentes' }); continue; }
      if (!ex[0]) {
        const k = Object.keys(c);
        const { rows } = await query(`INSERT INTO ${S}.lead (${k.join(',')}) VALUES (${k.map((_, j) => `$${j + 1}`).join(',')}) RETURNING id`, k.map((x) => c[x]));
        if (contas.length) await gravarContas(rows[0].id, contas);
        novos++;
        continue;
      }
      const falta = {};
      for (const k of ['nome', 'empresa', 'cargo', 'telefone', 'email', 'linkedin', 'origem', 'observacao']) if (c[k] && !ex[0][k]) falta[k] = c[k];
      if (Object.keys(falta).length) await atualizar('lead', ex[0].id, { ...falta, atualizado_em: new Date() });
      const antes = (await contasDe([ex[0].id])).get(Number(ex[0].id)) || [];
      if (contas.length) await gravarContas(ex[0].id, contas);
      if (Object.keys(falta).length || contas.some((ct) => !antes.some((a) => a.conta === ct.conta))) atualizados++;
      else ignorados++;
    } catch (e) {
      ignorados++;
      erros.push({ linha: i + 1, motivo: e.message });
    }
  }
  return { fonte: 'fornetech · leads', total: lista.length, novos, atualizados, ignorados, erros: erros.slice(0, 50), totalErros: erros.length };
}

async function listar(q) {
  const w = ['true'], p = [];
  if (q.busca) { p.push(`%${q.busca.trim()}%`); w.push(`(nome ILIKE $${p.length} OR empresa ILIKE $${p.length} OR email ILIKE $${p.length} OR telefone ILIKE $${p.length} OR cargo ILIKE $${p.length} OR linkedin ILIKE $${p.length} OR observacao ILIKE $${p.length})`); }
  if (q.status) { p.push(q.status); w.push(`status = $${p.length}`); }
  if (q.origem) { p.push(q.origem); w.push(`origem = $${p.length}`); }
  if (q.tem === 'email') w.push('email IS NOT NULL');
  if (q.tem === 'telefone') w.push('telefone IS NOT NULL');
  if (q.tem === 'ambos') w.push('email IS NOT NULL AND telefone IS NOT NULL');
  if (q.tem === 'linkedin') w.push('linkedin IS NOT NULL');
  if (q.tem === 'mensagem') w.push(`EXISTS (SELECT 1 FROM ${S}.lead_linkedin_conta c WHERE c.lead_id = ${S}.lead.id AND c.status = 'conectado')`);
  if (q.conta) { p.push(q.conta); w.push(`EXISTS (SELECT 1 FROM ${S}.lead_linkedin_conta c WHERE c.lead_id = ${S}.lead.id AND c.conta = $${p.length})`); }
  const pg = pagina(q, 100, 1000);
  const [{ rows: t }, { rows }] = await Promise.all([
    query(`SELECT count(*)::int n FROM ${S}.lead WHERE ${w.join(' AND ')}`, p),
    query(`SELECT * FROM ${S}.lead WHERE ${w.join(' AND ')} ORDER BY id DESC LIMIT ${pg.limite} OFFSET ${pg.offset}`, p),
  ]);
  const cmap = await contasDe(rows.map((r) => r.id));
  return { fonte: 'fornetech · leads', pagina: pg.pagina, totalPaginas: Math.max(1, Math.ceil(t[0].n / pg.limite)), totalRegistros: t[0].n, total: rows.length, leads: rows.map((r) => json(r, cmap.get(Number(r.id)) || [])) };
}

async function resumo() {
  const { rows } = await query(
    `SELECT status, origem, (telefone IS NOT NULL) AS tel, (email IS NOT NULL) AS em, (linkedin IS NOT NULL) AS li, count(*)::int n FROM ${S}.lead GROUP BY 1,2,3,4,5`);
  const por = (f) => Object.entries(rows.reduce((o, r) => { const k = f(r); o[k] = (o[k] || 0) + r.n; return o; }, {})).map(([nome, n]) => ({ nome, n }));
  const { rows: contas } = await query(
    `SELECT conta, max(conta_nome) AS nome, count(*) FILTER (WHERE status='conectado')::int conectados, count(*)::int n
     FROM ${S}.lead_linkedin_conta GROUP BY conta ORDER BY conta`);
  const { rows: msg } = await query(
    `SELECT count(DISTINCT lead_id)::int n FROM ${S}.lead_linkedin_conta WHERE status='conectado'`);
  return {
    fonte: 'fornetech · leads', total: rows.reduce((s, r) => s + r.n, 0),
    porStatus: por((r) => r.status), porOrigem: por((r) => r.origem || '(sem origem)'),
    porContato: por((r) => contatoDe({ telefone: r.tel, email: r.em, linkedin: r.li }) || '(sem contato)'),
    comLinkedin: rows.filter((r) => r.li).reduce((s, r) => s + r.n, 0),
    podeMensagem: msg[0]?.n || 0,
    porConta: contas.map((c) => ({ conta: c.conta, nome: c.nome, conectados: c.conectados, total: c.n })),
  };
}

const dup = (e) => (e.code === '23505' ? httpError(409, 'já existe um lead com esse linkedin, telefone ou e-mail') : e);

export const LEADS_ROTAS = ['GET /leads', 'GET /leads/resumo', 'POST /leads', 'POST /leads/importar', 'GET /leads/:id', 'PATCH /leads/:id', 'DELETE /leads/:id'];
export const ehRotaLeads = (p) => p === '/leads' || p.startsWith('/leads/');

export async function handleLeads(method, path, q, lerCorpo) {
  await garantirSchema();
  const [a, b] = path.split('/').filter(Boolean).slice(1);
  try {
    if (!a) {
      if (method === 'GET') return listar(q);
      if (method === 'POST') {
        const body = await lerCorpo();
        const c = campos(body, true), k = Object.keys(c);
        const { rows } = await query(`INSERT INTO ${S}.lead (${k.join(',')}) VALUES (${k.map((_, j) => `$${j + 1}`).join(',')}) RETURNING *`, k.map((x) => c[x]));
        const contas = contasDoBody(body);
        if (contas.length) await gravarContas(rows[0].id, contas);
        const cmap = await contasDe([rows[0].id]);
        return { lead: json(rows[0], cmap.get(Number(rows[0].id)) || []) };
      }
    } else if (a === 'resumo' && method === 'GET') return resumo();
    else if (a === 'importar' && method === 'POST') return importar(await lerCorpo());
    else if (num(a) && !b) {
      if (method === 'GET') {
        const { rows } = await query(`SELECT * FROM ${S}.lead WHERE id=$1`, [num(a)]);
        if (!rows[0]) throw httpError(404, 'lead não encontrado');
        const cmap = await contasDe([rows[0].id]);
        return { lead: json(rows[0], cmap.get(Number(rows[0].id)) || []) };
      }
      if (method === 'PATCH') {
        const body = await lerCorpo();
        const c = campos(body, false);
        const { rows: at } = await query(`SELECT telefone, email, linkedin FROM ${S}.lead WHERE id=$1`, [num(a)]);
        if (!at[0]) throw httpError(404, 'lead não encontrado');
        const tel = 'telefone' in c ? c.telefone : at[0].telefone;
        const em = 'email' in c ? c.email : at[0].email;
        const li = 'linkedin' in c ? c.linkedin : at[0].linkedin;
        if (!tel && !em && !li) throw httpError(400, 'o lead precisa de telefone, e-mail ou linkedin');
        const row = Object.keys(c).length ? await atualizar('lead', num(a), { ...c, atualizado_em: new Date() }) : (await query(`SELECT * FROM ${S}.lead WHERE id=$1`, [num(a)])).rows[0];
        const contas = contasDoBody(body);
        if (contas.length) await gravarContas(num(a), contas);
        const cmap = await contasDe([num(a)]);
        return { lead: json(row, cmap.get(Number(num(a))) || []) };
      }
      if (method === 'DELETE') return apagar('lead', num(a));
    } else return null;
  } catch (e) {
    throw dup(e);
  }
  throw httpError(405, 'method not allowed');
}
