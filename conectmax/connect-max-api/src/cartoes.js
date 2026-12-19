/**
 * Cartões (Trello #25): controle mensal dos cartões usados nas compras (planilha "Cartões - ConectMax Campinas").
 * Cada mês tem, por cartão, vencimento, limite e os lançamentos (data, pedido, produto, valor).
 *
 *   GET    /cartoes                          cartões cadastrados
 *   POST   /cartoes                          { nome, titular?, limiteTotal? }
 *   PATCH  /cartoes/:id                      edita (ativo=false esconde)
 *   GET    /cartoes/resumo?mes=aaaa-mm       por cartão: limite, utilizado (soma dos lançamentos), disponível, vencimento; + total do mês
 *   GET    /cartoes/meses                    total de lançamentos por mês e por cartão (série)
 *   PUT    /cartoes/faturas                  { cartaoId, mes, vencimento?, limiteTotal? } define vencimento/limite do cartão no mês
 *   GET    /cartoes/lancamentos              mes, cartao, busca, pedido, conferido=0|1, pagina, limite
 *   POST   /cartoes/lancamentos              { cartaoId, mes, data, pedido?, produto?, valor, conferido? }
 *   PATCH  /cartoes/lancamentos/:id · DELETE /cartoes/lancamentos/:id
 *
 * valor negativo = reembolso/estorno. conferido = marcado "ok" na planilha (lançamento já batido com a fatura).
 */
import { query } from './db.js';
import { S, httpError, schemaUmaVez, n2, dia, texto, numero, data, mes as vMes, corpo, atualizar, inserir, apagar, num, pagina } from './fin-util.js';

export const garantirSchema = schemaUmaVez(`
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.cartao (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  titular TEXT,
  limite_total NUMERIC(14,2),
  ativo BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cartao_nome ON ${S}.cartao (lower(btrim(nome)));
CREATE TABLE IF NOT EXISTS ${S}.cartao_fatura (
  cartao_id BIGINT NOT NULL REFERENCES ${S}.cartao(id) ON DELETE CASCADE,
  mes TEXT NOT NULL,
  vencimento DATE,
  limite_total NUMERIC(14,2),
  PRIMARY KEY (cartao_id, mes)
);
CREATE TABLE IF NOT EXISTS ${S}.cartao_lancamento (
  id BIGSERIAL PRIMARY KEY,
  cartao_id BIGINT NOT NULL REFERENCES ${S}.cartao(id) ON DELETE CASCADE,
  mes TEXT NOT NULL,
  data DATE,
  pedido TEXT,
  produto TEXT,
  valor NUMERIC(14,2) NOT NULL,
  conferido BOOLEAN NOT NULL DEFAULT false,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cartao_lanc ON ${S}.cartao_lancamento (mes, cartao_id);
`);

const cartaoJson = (r) => ({ id: Number(r.id), nome: r.nome, titular: r.titular, limiteTotal: n2(r.limite_total), ativo: r.ativo });
const lancJson = (r) => ({
  id: Number(r.id), cartaoId: Number(r.cartao_id), cartao: r.cartao_nome, mes: r.mes, data: dia(r.data), pedido: r.pedido,
  produto: r.produto, valor: n2(r.valor), conferido: r.conferido,
});

async function resumo(q) {
  const m = q.mes ? vMes(q.mes) : null;
  if (!m) throw httpError(400, 'mes (aaaa-mm) é obrigatório');
  const { rows } = await query(
    `SELECT c.id, c.nome, c.titular, c.ativo, COALESCE(f.limite_total, c.limite_total) AS limite, f.vencimento,
            COALESCE(sum(l.valor),0) AS utilizado, count(l.id)::int AS lancamentos,
            COALESCE(sum(l.valor) FILTER (WHERE l.conferido),0) AS conferido
       FROM ${S}.cartao c
       LEFT JOIN ${S}.cartao_fatura f ON f.cartao_id=c.id AND f.mes=$1
       LEFT JOIN ${S}.cartao_lancamento l ON l.cartao_id=c.id AND l.mes=$1
      GROUP BY c.id, f.cartao_id, f.limite_total, f.vencimento
      ORDER BY c.nome`, [m]);
  const cartoes = rows.map((r) => ({
    id: Number(r.id), nome: r.nome, titular: r.titular, ativo: r.ativo, vencimento: dia(r.vencimento), limiteTotal: n2(r.limite),
    utilizado: n2(r.utilizado), disponivel: r.limite == null ? null : n2(r.limite - r.utilizado), lancamentos: r.lancamentos, conferido: n2(r.conferido),
    aConferir: n2(r.utilizado - r.conferido),
  })).filter((c) => c.lancamentos > 0 || c.vencimento);
  const soma = (k) => n2(cartoes.reduce((s, c) => s + (c[k] || 0), 0));
  return { fonte: 'fornetech · cartoes', mes: m, totalUtilizado: soma('utilizado'), totalLimite: soma('limiteTotal'), totalDisponivel: soma('disponivel'), totalAConferir: soma('aConferir'), cartoes };
}

async function meses() {
  const { rows } = await query(
    `SELECT l.mes, c.id, c.nome, sum(l.valor) AS total FROM ${S}.cartao_lancamento l JOIN ${S}.cartao c ON c.id=l.cartao_id
      GROUP BY l.mes, c.id ORDER BY l.mes, c.nome`);
  const por = new Map();
  for (const r of rows) {
    const x = por.get(r.mes) ?? por.set(r.mes, { mes: r.mes, total: 0, cartoes: [] }).get(r.mes);
    x.total = n2(x.total + Number(r.total));
    x.cartoes.push({ id: Number(r.id), nome: r.nome, total: n2(r.total) });
  }
  return { fonte: 'fornetech · cartoes', meses: [...por.values()] };
}

async function listar(q) {
  const w = ['true'], p = [];
  const add = (sql, v) => { p.push(v); w.push(sql.replace('?', `$${p.length}`)); };
  if (q.mes) add('l.mes = ?', vMes(q.mes));
  if (q.cartao) add('l.cartao_id = ?', Number(q.cartao));
  if (q.busca) { p.push(`%${q.busca.trim()}%`); w.push(`(l.produto ILIKE $${p.length} OR l.pedido ILIKE $${p.length})`); }
  if (q.pedido) add('l.pedido ILIKE ?', `%${q.pedido.trim()}%`);
  if (q.conferido === '1' || q.conferido === '0') w.push(`l.conferido = ${q.conferido === '1'}`);
  const pg = pagina(q);
  const [{ rows: t }, { rows }] = await Promise.all([
    query(`SELECT count(*)::int n, COALESCE(sum(l.valor),0) total FROM ${S}.cartao_lancamento l WHERE ${w.join(' AND ')}`, p),
    query(`SELECT l.*, c.nome AS cartao_nome FROM ${S}.cartao_lancamento l JOIN ${S}.cartao c ON c.id=l.cartao_id WHERE ${w.join(' AND ')}
            ORDER BY l.mes DESC, l.data DESC NULLS LAST, l.id DESC LIMIT ${pg.limite} OFFSET ${pg.offset}`, p),
  ]);
  return { fonte: 'fornetech · cartoes', pagina: pg.pagina, totalPaginas: Math.max(1, Math.ceil(t[0].n / pg.limite)), totalRegistros: t[0].n, total: n2(t[0].total), lancamentos: rows.map(lancJson) };
}

function camposLanc(b, criar) {
  corpo(b);
  const o = {};
  if (criar || 'cartaoId' in b) o.cartao_id = Math.floor(numero(b.cartaoId, 'cartaoId'));
  if (criar || 'mes' in b) o.mes = vMes(b.mes);
  if ('data' in b) o.data = data(b.data, 'data');
  if ('pedido' in b) o.pedido = texto(b.pedido);
  if ('produto' in b) o.produto = texto(b.produto);
  if (criar || 'valor' in b) o.valor = numero(b.valor, 'valor');
  if ('conferido' in b) o.conferido = Boolean(b.conferido);
  return o;
}

function camposCartao(b, criar) {
  corpo(b);
  const o = {};
  if (criar || 'nome' in b) { const t = texto(b.nome); if (!t) throw httpError(400, 'nome é obrigatório'); o.nome = t; }
  if ('titular' in b) o.titular = texto(b.titular);
  if ('limiteTotal' in b) o.limite_total = numero(b.limiteTotal, 'limiteTotal', { nulo: true });
  if ('ativo' in b) o.ativo = Boolean(b.ativo);
  return o;
}

const fk = (e) => (e.code === '23503' ? httpError(400, 'cartão inexistente') : e.code === '23505' ? httpError(409, 'já existe um cartão com esse nome') : e);

export const CARTOES_ROTAS = [
  'GET /cartoes', 'POST /cartoes', 'PATCH /cartoes/:id', 'GET /cartoes/resumo', 'GET /cartoes/meses', 'PUT /cartoes/faturas',
  'GET /cartoes/lancamentos', 'POST /cartoes/lancamentos', 'PATCH /cartoes/lancamentos/:id', 'DELETE /cartoes/lancamentos/:id',
];
export const ehRotaCartoes = (p) => p === '/cartoes' || p.startsWith('/cartoes/');

export async function handleCartoes(method, path, q, lerCorpo) {
  await garantirSchema();
  const [a, b, c] = path.split('/').filter(Boolean).slice(1);
  try {
    if (!a) {
      if (method === 'GET') { const { rows } = await query(`SELECT * FROM ${S}.cartao ORDER BY nome`); return { fonte: 'fornetech · cartoes', cartoes: rows.map(cartaoJson) }; }
      if (method === 'POST') return { cartao: cartaoJson(await inserir('cartao', camposCartao(await lerCorpo(), true))) };
    } else if (a === 'resumo' && method === 'GET') return resumo(q);
    else if (a === 'meses' && method === 'GET') return meses();
    else if (a === 'faturas' && method === 'PUT') {
      const bd = corpo(await lerCorpo());
      const cartaoId = Math.floor(numero(bd.cartaoId, 'cartaoId')), m = vMes(bd.mes);
      const venc = 'vencimento' in bd ? data(bd.vencimento, 'vencimento') : null;
      const lim = 'limiteTotal' in bd ? numero(bd.limiteTotal, 'limiteTotal', { nulo: true }) : null;
      await query(
        `INSERT INTO ${S}.cartao_fatura (cartao_id, mes, vencimento, limite_total) VALUES ($1,$2,$3,$4)
         ON CONFLICT (cartao_id, mes) DO UPDATE SET vencimento=COALESCE($3, ${S}.cartao_fatura.vencimento), limite_total=COALESCE($4, ${S}.cartao_fatura.limite_total)`,
        [cartaoId, m, venc, lim]);
      return resumo({ mes: m });
    } else if (a === 'lancamentos') {
      if (!b) {
        if (method === 'GET') return listar(q);
        if (method === 'POST') {
          const r = await inserir('cartao_lancamento', camposLanc(await lerCorpo(), true));
          return { lancamento: lancJson({ ...r, cartao_nome: null }) };
        }
      } else if (num(b) && !c) {
        if (method === 'PATCH') return { lancamento: lancJson({ ...(await atualizar('cartao_lancamento', num(b), camposLanc(await lerCorpo(), false))), cartao_nome: null }) };
        if (method === 'DELETE') return apagar('cartao_lancamento', num(b));
      } else return null;
    } else if (num(a) && !b && method === 'PATCH') return { cartao: cartaoJson(await atualizar('cartao', num(a), camposCartao(await lerCorpo(), false))) };
    else return null;
  } catch (e) {
    throw fk(e);
  }
  throw httpError(405, 'method not allowed');
}
