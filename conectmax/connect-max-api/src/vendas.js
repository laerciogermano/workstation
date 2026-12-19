/**
 * Vendas Fornetech (Trello #18: "Lista de produtos comprados com valor de custo, valor final e margem").
 * Dados próprios no Postgres (schema fornetech), carregados da planilha "Vendas ConectMax Campinas".
 *
 *   GET   /vendas           lista (busca, vendedor, empresa, mes, de, ate, sem_custo, pagina, limite)
 *   GET   /vendas/resumo    totais (opcionalmente filtrados como a lista)
 *   POST  /vendas           cria venda
 *   GET   /vendas/:pedido   venda pelo número do pedido
 *   PATCH /vendas/:pedido   edita venda
 *
 * Uma linha por pedido. `itens` é extraído do texto "3und. X | 1und. Y" da coluna Produto.
 * lucro = valorNf − precoCusto (a planilha trazia #REF! em Custo Total/Lucro L./Margem L.).
 * valorFrete = frete da Logística (logistica_detalhe), cruzado pelo nº do pedido.
 */
import { query } from './db.js';
import { comFreteNaVenda, comFreteNasVendas } from './frete-logistica.js';

const S = 'fornetech';
let pronto = null;

const DDL = `
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.venda (
  id BIGSERIAL PRIMARY KEY,
  pedido BIGINT NOT NULL UNIQUE,
  data_pedido DATE NOT NULL,
  cliente TEXT,
  vendedor TEXT,
  oc TEXT,
  nf TEXT,
  empresa TEXT,
  produto TEXT NOT NULL,
  itens JSONB NOT NULL DEFAULT '[]',
  preco_custo NUMERIC(14,2),
  valor_produtos NUMERIC(14,2),
  frete NUMERIC(14,2),
  motoboy NUMERIC(14,2),
  correios NUMERIC(14,2),
  transportadora NUMERIC(14,2),
  brinde NUMERIC(14,2),
  valor_nf NUMERIC(14,2),
  margem_pct NUMERIC(8,2),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_venda_data ON ${S}.venda (data_pedido DESC, pedido DESC);
CREATE INDEX IF NOT EXISTS idx_venda_vendedor ON ${S}.venda (vendedor);
`;

export function garantirSchema() {
  pronto ??= query(DDL).catch((e) => {
    pronto = null;
    throw e;
  });
  return pronto;
}

const httpError = (status, message) => Object.assign(new Error(message), { status, expose: true });
const n = (v) => (v == null ? null : Number(v));
const r2 = (v) => Math.round(v * 100) / 100;
// o pg entrega DATE como meia-noite local: ler pelos getters locais, não por toISOString (que recuava 1 dia)
const dia = (d) => {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

/** "3und. CABO | 1und. CAPA" → [{quantidade:3, descricao:'CABO'}, …] */
export function parseItens(produto) {
  return String(produto ?? '')
    .split('|')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((p) => {
      const m = p.match(/^(\d+(?:[.,]\d+)?)\s*und\.?\s*(.*)$/i);
      return m
        ? { quantidade: Number(m[1].replace(',', '.')), descricao: m[2].trim() }
        : { quantidade: null, descricao: p };
    });
}

const COLS = `id, pedido, data_pedido, cliente, vendedor, oc, nf, empresa, produto, itens, preco_custo,
  valor_produtos, frete, motoboy, correios, transportadora, brinde, valor_nf, margem_pct, atualizado_em`;

function venda(r) {
  const custo = n(r.preco_custo);
  const nf = n(r.valor_nf);
  return {
    id: Number(r.id),
    pedido: Number(r.pedido),
    dataPedido: dia(r.data_pedido),
    cliente: r.cliente,
    vendedor: r.vendedor,
    oc: r.oc,
    nf: r.nf,
    empresa: r.empresa,
    produto: r.produto,
    itens: r.itens,
    precoCusto: custo,
    valorProdutos: n(r.valor_produtos),
    frete: n(r.frete),
    motoboy: n(r.motoboy),
    correios: n(r.correios),
    transportadora: n(r.transportadora),
    brinde: n(r.brinde),
    valorNf: nf,
    lucro: custo != null && nf != null ? r2(nf - custo) : null,
    margemPct: n(r.margem_pct),
    atualizadoEm: r.atualizado_em ? new Date(r.atualizado_em).toISOString() : null,
  };
}

/* ------------------------------------------------------------- validação */

function numero(v, campo) {
  if (v == null || v === '') return null;
  const x = typeof v === 'string' ? Number(v.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')) : Number(v);
  if (!Number.isFinite(x)) throw httpError(400, `${campo} inválido`);
  return x;
}

function data(v, campo) {
  const m = String(v ?? '').match(/^(\d{4})-(\d{2})-(\d{2})$/) || String(v ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) throw httpError(400, `${campo} deve ser aaaa-mm-dd ou dd/mm/aaaa`);
  const iso = m[1].length === 4 ? `${m[1]}-${m[2]}-${m[3]}` : `${m[3]}-${m[2]}-${m[1]}`;
  if (Number.isNaN(Date.parse(iso))) throw httpError(400, `${campo} inválido`);
  return iso;
}

const texto = (v) => (v == null ? null : String(v).trim() || null);

const NUMS = {
  precoCusto: 'preco_custo',
  valorProdutos: 'valor_produtos',
  frete: 'frete',
  motoboy: 'motoboy',
  correios: 'correios',
  transportadora: 'transportadora',
  brinde: 'brinde',
  valorNf: 'valor_nf',
  margemPct: 'margem_pct',
};
const TEXTOS = { cliente: 'cliente', vendedor: 'vendedor', oc: 'oc', nf: 'nf', empresa: 'empresa' };

function campos(body, { criar }) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'corpo deve ser um objeto JSON');
  const out = {};
  if (criar || 'pedido' in body) {
    const p = Math.floor(numero(body.pedido, 'pedido') ?? NaN);
    if (!(p > 0)) throw httpError(400, 'pedido é obrigatório');
    out.pedido = p;
  }
  if (criar || 'dataPedido' in body) out.data_pedido = data(body.dataPedido, 'dataPedido');
  if (criar || 'produto' in body) {
    const p = texto(body.produto);
    if (!p) throw httpError(400, 'produto é obrigatório');
    out.produto = p;
    out.itens = JSON.stringify(parseItens(p));
  }
  for (const [k, c] of Object.entries(TEXTOS)) if (k in body) out[c] = texto(body[k]);
  for (const [k, c] of Object.entries(NUMS)) if (k in body) out[c] = numero(body[k], k);
  // margem calculada quando há custo e NF e ela não foi informada
  if (criar && !('margemPct' in body) && out.preco_custo > 0 && out.valor_nf != null) {
    out.margem_pct = r2((out.valor_nf / out.preco_custo - 1) * 100);
  }
  return out;
}

/* ----------------------------------------------------------------- rotas */

function filtro(q) {
  const where = ['true'];
  const params = [];
  const add = (sql, v) => {
    params.push(v);
    where.push(sql.replace('$?', `$${params.length}`));
  };
  if (q.busca) add('(produto ILIKE $? OR cliente ILIKE $? OR pedido::text = btrim($?::text, \'%\'))', `%${q.busca.trim()}%`);
  if (q.vendedor) add('upper(vendedor) = upper($?)', q.vendedor.trim());
  if (q.empresa) add('upper(empresa) = upper($?)', q.empresa.trim());
  if (q.mes) {
    if (!/^\d{4}-\d{2}$/.test(q.mes)) throw httpError(400, 'mes deve ser aaaa-mm');
    add("to_char(data_pedido,'YYYY-MM') = $?", q.mes);
  }
  if (q.de) add('data_pedido >= $?', data(q.de, 'de'));
  if (q.ate) add('data_pedido <= $?', data(q.ate, 'ate'));
  if (q.sem_custo === '1' || q.sem_custo === 'true') where.push('preco_custo IS NULL');
  return { cond: where.join(' AND '), params };
}

const TOTAIS = `count(*)::int AS vendas,
  COALESCE(sum(preco_custo),0) AS custo,
  COALESCE(sum(valor_nf),0) AS nf,
  COALESCE(sum(valor_nf - preco_custo),0) AS lucro,
  COALESCE(sum(valor_nf) FILTER (WHERE preco_custo IS NOT NULL),0) AS nf_com_custo,
  count(*) FILTER (WHERE preco_custo IS NULL)::int AS sem_custo`;

function totais(t) {
  const custo = n(t.custo);
  const lucro = n(t.lucro);
  return {
    vendas: t.vendas,
    semCusto: t.sem_custo,
    totalCusto: r2(custo),
    totalNf: r2(n(t.nf)),
    totalLucro: r2(lucro),
    margemPct: custo > 0 ? r2((lucro / custo) * 100) : null,
  };
}

async function listar(q) {
  const { cond, params } = filtro(q);
  const limite = Math.min(Math.max(Math.floor(Number(q.limite)) || 100, 1), 500);
  const pagina = Math.max(Math.floor(Number(q.pagina)) || 1, 1);
  const [{ rows: tot }, { rows }] = await Promise.all([
    query(`SELECT ${TOTAIS} FROM ${S}.venda WHERE ${cond}`, params),
    query(
      `SELECT ${COLS} FROM ${S}.venda WHERE ${cond}
       ORDER BY data_pedido DESC, pedido DESC LIMIT ${limite} OFFSET ${(pagina - 1) * limite}`,
      params,
    ),
  ]);
  const t = totais(tot[0]);
  return {
    fonte: 'fornetech · vendas',
    pagina,
    totalPaginas: Math.max(1, Math.ceil(t.vendas / limite)),
    totalRegistros: t.vendas,
    totais: t,
    total: rows.length,
    vendas: await comFreteNasVendas(rows.map(venda)),
  };
}

async function resumo(q) {
  const { cond, params } = filtro(q);
  const [{ rows: tot }, { rows: porMes }, { rows: porVendedor }] = await Promise.all([
    query(`SELECT ${TOTAIS} FROM ${S}.venda WHERE ${cond}`, params),
    query(
      `SELECT to_char(data_pedido,'YYYY-MM') AS chave, ${TOTAIS} FROM ${S}.venda WHERE ${cond} GROUP BY 1 ORDER BY 1`,
      params,
    ),
    query(
      `SELECT vendedor AS chave, ${TOTAIS} FROM ${S}.venda WHERE ${cond} GROUP BY 1 ORDER BY sum(valor_nf) DESC NULLS LAST`,
      params,
    ),
  ]);
  return {
    fonte: 'fornetech · vendas',
    ...totais(tot[0]),
    porMes: porMes.map((r) => ({ mes: r.chave, ...totais(r) })),
    porVendedor: porVendedor.map((r) => ({ vendedor: r.chave, ...totais(r) })),
  };
}

async function obter(pedido) {
  const { rows } = await query(`SELECT ${COLS} FROM ${S}.venda WHERE pedido=$1`, [pedido]);
  if (!rows[0]) throw httpError(404, 'venda não encontrada');
  return rows[0];
}

/** @returns {Promise<Map<number,object>>} vazio se a tabela ainda não existe ou o banco falha */
export async function vendasPorPedido(ids) {
  const lista = [...new Set(ids.map(Number).filter(Number.isSafeInteger))];
  const out = new Map();
  if (!lista.length) return out;
  try {
    await garantirSchema();
    const { rows } = await query(`SELECT ${COLS} FROM ${S}.venda WHERE pedido = ANY($1::bigint[])`, [lista]);
    const vendas = await comFreteNasVendas(rows.map(venda));
    for (const v of vendas) out.set(Number(v.pedido), v);
  } catch (err) {
    console.error(err);
  }
  return out;
}

const duplicado = (e) => (e?.code === '23505' ? httpError(409, 'já existe venda com esse pedido') : e);

async function criar(body) {
  const c = campos(body, { criar: true });
  const chaves = Object.keys(c);
  try {
    const { rows } = await query(
      `INSERT INTO ${S}.venda (${chaves.join(',')}) VALUES (${chaves.map((_, i) => `$${i + 1}`).join(',')})
       RETURNING ${COLS}`,
      chaves.map((k) => c[k]),
    );
    return { fonte: 'fornetech · vendas', venda: await comFreteNaVenda(venda(rows[0])) };
  } catch (e) {
    throw duplicado(e);
  }
}

async function editar(pedido, body) {
  const c = campos(body, { criar: false });
  const chaves = Object.keys(c);
  if (!chaves.length) throw httpError(400, 'nenhum campo para alterar');
  try {
    const { rows } = await query(
      `UPDATE ${S}.venda SET ${chaves.map((k, i) => `${k}=$${i + 2}`).join(',')}, atualizado_em=now()
       WHERE pedido=$1 RETURNING ${COLS}`,
      [pedido, ...chaves.map((k) => c[k])],
    );
    if (!rows[0]) throw httpError(404, 'venda não encontrada');
    return { fonte: 'fornetech · vendas', venda: await comFreteNaVenda(venda(rows[0])) };
  } catch (e) {
    throw duplicado(e);
  }
}

/* -------------------------------------------------------------- despacho */

export const VENDAS_ROTAS = [
  'GET /vendas',
  'GET /vendas/resumo',
  'POST /vendas',
  'GET /vendas/:pedido',
  'PATCH /vendas/:pedido',
];

export const ehRotaVendas = (path) => path === '/vendas' || path.startsWith('/vendas/');

/** @returns {Promise<object|null>} null = rota inexistente */
export async function handleVendas(method, path, q, lerCorpo) {
  await garantirSchema();
  const m = path.match(/^\/vendas(?:\/(resumo|\d+))?$/);
  if (!m) return null;
  const alvo = m[1];
  if (!alvo) {
    if (method === 'GET') return listar(q);
    if (method === 'POST') return criar(await lerCorpo());
  } else if (alvo === 'resumo') {
    if (method === 'GET') return resumo(q);
  } else {
    const pedido = Number(alvo);
    if (method === 'GET') return { fonte: 'fornetech · vendas', venda: await comFreteNaVenda(venda(await obter(pedido))) };
    if (method === 'PATCH') return editar(pedido, await lerCorpo());
  }
  throw httpError(405, 'method not allowed');
}
