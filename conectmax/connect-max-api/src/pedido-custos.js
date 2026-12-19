/**
 * Custos por pedido: planilha de vendas (Trello lista de produtos) + planilha de comissão.
 * Dados em fornetech.pedido_custo e fornetech.venda. Entram no `custos` do pedido e de cada item em
 *   GET /pedidos, GET /pedidos/:id, GET /db/pedidos, GET /db/pedidos/:id
 * só para quem pode ver vendas (vendas:ler, escopo `todos`) — custo e margem não vão para vendedor `proprio`.
 *
 *   GET /pedidos/:id/custos   custos de um pedido
 *   PUT /pedidos/:id/custos   cria ou atualiza (só os campos enviados mudam; royalties entra por aqui)
 */
import { query } from './db.js';
import { pode } from './rbac.js';
import { vendasPorPedido } from './vendas.js';
import { valorFreteDoPedido } from './frete-logistica.js';

const S = 'fornetech';
let pronto = null;

const DDL = `
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.pedido_custo (
  pedido BIGINT PRIMARY KEY,
  vendedor_comissao TEXT,
  data_pedido DATE,
  cliente TEXT,
  oc TEXT,
  nf TEXT,
  produto TEXT,
  preco_custo NUMERIC(14,2),
  preco_venda NUMERIC(14,2),
  frete_compra NUMERIC(14,2),
  frete_envio NUMERIC(14,2),
  brinde NUMERIC(14,2),
  valor_nf NUMERIC(14,2),
  margem_pct NUMERIC(8,2),
  comissao_pct NUMERIC(6,2),
  comissao NUMERIC(14,2),
  comissao_status TEXT,
  royalties NUMERIC(14,2),
  fonte TEXT,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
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

export function custos(r) {
  const soma = [r.preco_custo, r.frete_compra, r.frete_envio, r.brinde, r.royalties].map((v) => n(v) ?? 0);
  return {
    pedido: Number(r.pedido),
    vendedorComissao: r.vendedor_comissao,
    dataPedido: dia(r.data_pedido),
    cliente: r.cliente,
    oc: r.oc,
    nf: r.nf,
    produto: r.produto,
    precoCusto: n(r.preco_custo),
    precoVenda: n(r.preco_venda),
    freteCompra: n(r.frete_compra),
    freteEnvio: n(r.frete_envio),
    brinde: n(r.brinde),
    valorNf: n(r.valor_nf),
    margemPct: n(r.margem_pct),
    comissaoPct: n(r.comissao_pct),
    comissao: n(r.comissao),
    comissaoStatus: r.comissao_status,
    royalties: n(r.royalties),
    custoTotal: r2(soma.reduce((a, b) => a + b, 0)),
    fonte: r.fonte,
    atualizadoEm: r.atualizado_em ? new Date(r.atualizado_em).toISOString() : null,
  };
}

/** @returns {Promise<Map<number,object>>} vazio se a tabela ainda não existe ou o banco falha */
export async function custosPorPedido(ids) {
  const lista = [...new Set(ids.map(Number).filter(Number.isSafeInteger))];
  const out = new Map();
  if (!lista.length) return out;
  try {
    await garantirSchema();
    const { rows } = await query(`SELECT * FROM ${S}.pedido_custo WHERE pedido = ANY($1::bigint[])`, [lista]);
    for (const r of rows) out.set(Number(r.pedido), custos(r));
  } catch (err) {
    console.error(err);
  }
  return out;
}

export const veCustos = (principal) =>
  !principal || (principal.escopo === 'todos' && pode(principal, 'vendas:ler'));

const idDe = (p) => Number(p?.id ?? p?.numero ?? p?.pedido);

const somaFrete = (v) => {
  const partes = [v?.frete, v?.motoboy, v?.correios, v?.transportadora];
  if (partes.every((x) => x == null)) return null;
  return r2(partes.reduce((a, b) => a + (b ?? 0), 0));
};

/** Junta a planilha de vendas (todos os campos) com a de comissão. Comissão prevalece nos números que as duas têm. */
function mesclarCustos(custo, venda) {
  if (!custo && !venda) return null;
  const base = custo
    ? { ...custo }
    : {
        pedido: venda.pedido,
        vendedorComissao: null,
        dataPedido: venda.dataPedido,
        cliente: venda.cliente,
        oc: venda.oc,
        nf: venda.nf,
        produto: venda.produto,
        precoCusto: venda.precoCusto,
        precoVenda: venda.valorProdutos,
        freteCompra: null,
        freteEnvio: somaFrete(venda),
        brinde: venda.brinde,
        valorNf: venda.valorNf,
        margemPct: venda.margemPct,
        comissaoPct: null,
        comissao: null,
        comissaoStatus: null,
        royalties: null,
        custoTotal: r2([venda.precoCusto, somaFrete(venda), venda.brinde].reduce((a, b) => a + (b ?? 0), 0)),
        fonte: 'planilha de vendas',
        atualizadoEm: venda.atualizadoEm ?? null,
      };
  if (!venda) return { ...base, venda: null };
  const preencher = (k, v) => {
    if (base[k] == null && v != null) base[k] = v;
  };
  preencher('dataPedido', venda.dataPedido);
  preencher('cliente', venda.cliente);
  preencher('oc', venda.oc);
  preencher('nf', venda.nf);
  preencher('produto', venda.produto);
  preencher('precoCusto', venda.precoCusto);
  preencher('precoVenda', venda.valorProdutos);
  preencher('freteEnvio', somaFrete(venda));
  preencher('brinde', venda.brinde);
  preencher('valorNf', venda.valorNf);
  preencher('margemPct', venda.margemPct);
  base.vendedorPlanilha = venda.vendedor;
  base.empresa = venda.empresa;
  base.valorProdutos = venda.valorProdutos;
  base.frete = venda.frete;
  base.motoboy = venda.motoboy;
  base.correios = venda.correios;
  base.transportadora = venda.transportadora;
  base.lucro = venda.lucro;
  base.itensPlanilha = venda.itens;
  base.venda = venda;
  base.custoTotal = r2([base.precoCusto, base.freteCompra, base.freteEnvio, base.brinde, base.royalties].reduce((a, b) => a + (b ?? 0), 0));
  return base;
}

function aplicarNosItens(pedido) {
  if (!Array.isArray(pedido?.itens)) return;
  for (const item of pedido.itens) item.custos = pedido.custos;
}

/** Acrescenta `custos` (ou null) a cada pedido e a cada item de uma resposta de lista ou de detalhe. */
export async function comCustos(out, principal) {
  if (!out || typeof out !== 'object' || !veCustos(principal)) return out;
  const itens = Array.isArray(out.pedidos) ? out.pedidos : out.pedido && typeof out.pedido === 'object' ? [out.pedido] : [];
  if (!itens.length) return out;
  const ids = itens.map(idDe);
  const [mapaCustos, mapaVendas] = await Promise.all([custosPorPedido(ids), vendasPorPedido(ids)]);
  for (const p of itens) {
    const id = idDe(p);
    p.custos = mesclarCustos(mapaCustos.get(id) ?? null, mapaVendas.get(id) ?? null);
    p.venda = mapaVendas.get(id) ?? null;
    aplicarNosItens(p);
  }
  return out;
}

/* ---------------------------------------------------------------- escrita */

const NUMS = {
  precoCusto: 'preco_custo', precoVenda: 'preco_venda', freteCompra: 'frete_compra', freteEnvio: 'frete_envio',
  brinde: 'brinde', valorNf: 'valor_nf', margemPct: 'margem_pct', comissaoPct: 'comissao_pct', comissao: 'comissao',
  royalties: 'royalties',
};
const TEXTOS = { vendedorComissao: 'vendedor_comissao', cliente: 'cliente', oc: 'oc', nf: 'nf', produto: 'produto', fonte: 'fonte' };

function numero(v, campo) {
  if (v == null || v === '') return null;
  const x = typeof v === 'string' ? Number(v.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')) : Number(v);
  if (!Number.isFinite(x)) throw httpError(400, `${campo} inválido`);
  return x;
}

export async function gravarCustos(pedido, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'corpo deve ser um objeto JSON');
  const c = {};
  for (const [k, col] of Object.entries(NUMS)) if (k in body) c[col] = numero(body[k], k);
  for (const [k, col] of Object.entries(TEXTOS)) if (k in body) c[col] = body[k] == null ? null : String(body[k]).trim() || null;
  if ('dataPedido' in body) {
    const v = body.dataPedido;
    if (v != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw httpError(400, 'dataPedido deve ser aaaa-mm-dd');
    c.data_pedido = v ?? null;
  }
  if ('comissaoStatus' in body) {
    if (body.comissaoStatus != null && !['ok', 'abaixo_margem'].includes(body.comissaoStatus)) {
      throw httpError(400, 'comissaoStatus deve ser ok ou abaixo_margem');
    }
    c.comissao_status = body.comissaoStatus ?? null;
  }
  const chaves = Object.keys(c);
  if (!chaves.length) throw httpError(400, 'nenhum campo para gravar');
  await garantirSchema();
  const { rows } = await query(
    `INSERT INTO ${S}.pedido_custo (pedido, ${chaves.join(',')}) VALUES ($1, ${chaves.map((_, i) => `$${i + 2}`).join(',')})
     ON CONFLICT (pedido) DO UPDATE SET ${chaves.map((k) => `${k}=EXCLUDED.${k}`).join(',')}, atualizado_em=now()
     RETURNING *`,
    [pedido, ...chaves.map((k) => c[k])],
  );
  return { fonte: 'fornetech · pedido_custo', pedido, custos: custos(rows[0]) };
}

export async function lerCustos(pedido) {
  await garantirSchema();
  const { rows } = await query(`SELECT * FROM ${S}.pedido_custo WHERE pedido=$1`, [pedido]);
  if (!rows[0]) throw httpError(404, 'sem custos lançados para este pedido');
  return { fonte: 'fornetech · pedido_custo', pedido, custos: custos(rows[0]) };
}

export const ehRotaCustos = (path) => /^\/pedidos\/\d+\/custos$/.test(path);
export const CUSTOS_ROTAS = ['GET /pedidos/:id/custos', 'PUT /pedidos/:id/custos'];

export async function handleCustos(method, path, principal, lerCorpo) {
  const pedido = Number(path.split('/')[2]);
  const permissao = method === 'GET' ? 'vendas:ler' : 'vendas:editar';
  if (principal && (principal.escopo !== 'todos' || !pode(principal, permissao))) {
    throw Object.assign(new Error(`sem permissão: ${permissao}`), { status: 403, expose: true });
  }
  if (method === 'GET') {
    const out = await lerCustos(pedido);
    out.valorFrete = await valorFreteDoPedido(pedido);
    return out;
  }
  if (method === 'PUT') return gravarCustos(pedido, await lerCorpo());
  throw httpError(405, 'method not allowed');
}
