/**
 * Valores de custo na Logística: cada item com o que custou, frete de compra,
 * frete de envio e totais. Sem isto a lista só traz `valor` (venda).
 *
 * Custo do item = soma de `fornecedores[].valorCusto`. Sem linha de fornecedor,
 * o item fica sem custo (não rateia o preço da planilha).
 * Totais: soma dos itens; se nenhum item tiver custo e a chave puder ver vendas,
 * usa `custos.precoCusto` / `freteCompra` / `freteEnvio` da planilha.
 *
 * Vale para GET /logistica, /logistica/:id, /db/logistica e /db/logistica/:id.
 * Caminho inverso: apagar este arquivo e as chamadas `comValoresNaLogistica`.
 */
import { query } from './db.js';
import { lockedFranquiaId } from './franquia.js';
import { fretePorPedido, valorFreteDe } from './frete-logistica.js';
import { custosPorPedido, veCustos } from './pedido-custos.js';
import { vendasPorPedido } from './vendas.js';

const T = 'portal_franqueado';
const r2 = (v) => Math.round(v * 100) / 100;
const n = (v) => {
  if (v == null || v === '') return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
};

const idDe = (p) => Number(p?.pedido ?? p?.id ?? p?.numero);

function fornUtil(f) {
  return f && (f.fornecedor || f.formaPagamento || n(f.quantidade) || n(f.valorCusto) || n(f.freteFornecedor));
}

function custoDoItem(item) {
  const forns = (Array.isArray(item?.fornecedores) ? item.fornecedores : []).filter(fornUtil);
  const custos = forns.map((f) => n(f.valorCusto)).filter((x) => x != null);
  const fretes = forns.map((f) => n(f.freteFornecedor)).filter((x) => x != null);
  const custo = custos.length ? r2(custos.reduce((a, b) => a + b, 0)) : null;
  const frete = fretes.length ? r2(fretes.reduce((a, b) => a + b, 0)) : null;
  const qtd = n(item?.quantidade);
  return {
    produto: item?.produto ?? null,
    quantidade: qtd,
    valorUnitario: n(item?.valorUnitario),
    total: n(item?.total),
    custo,
    custoUnitario: custo != null && qtd ? r2(custo / qtd) : null,
    freteFornecedor: frete,
    fornecedores: forns.map((f) => ({
      fornecedor: f.fornecedor || null,
      quantidade: n(f.quantidade),
      valorCusto: n(f.valorCusto),
      freteFornecedor: n(f.freteFornecedor),
      formaPagamento: f.formaPagamento || null,
    })),
  };
}

async function vendaPorPedido(ids) {
  const lista = [...new Set(ids.map(Number).filter(Number.isSafeInteger))];
  const out = new Map();
  if (!lista.length) return out;
  try {
    const { rows } = await query(
      `SELECT id, total FROM ${T}.pedido WHERE franquia_id=$1 AND id = ANY($2::bigint[])`,
      [lockedFranquiaId(), lista],
    );
    for (const r of rows) if (r.total != null) out.set(Number(r.id), Number(r.total));
  } catch (err) {
    console.error(err);
  }
  return out;
}

async function itensPorPedido(ids) {
  const lista = [...new Set(ids.map(Number).filter(Number.isSafeInteger))];
  const out = new Map();
  if (!lista.length) return out;
  const fid = lockedFranquiaId();
  try {
    const { rows } = await query(
      `SELECT chave, payload FROM ${T}.recurso
       WHERE franquia_id=$1 AND tipo='pedido_detalhe' AND chave = ANY($2::text[])`,
      [fid, lista.map(String)],
    );
    for (const r of rows) {
      if (Array.isArray(r.payload?.itens)) out.set(Number(r.chave), r.payload.itens);
    }
  } catch (err) {
    console.error(err);
  }
  const falta = lista.filter((id) => !out.has(id));
  if (!falta.length) return out;
  try {
    const { rows } = await query(
      `SELECT pedido_id, id_produto, produto, ncm, quantidade, valor_unitario, lucro_percentual,
              valor_extra, total, total_unidade
       FROM ${T}.pedido_item WHERE franquia_id=$1 AND pedido_id = ANY($2::bigint[])
       ORDER BY pedido_id, seq`,
      [fid, falta],
    );
    for (const r of rows) {
      const id = Number(r.pedido_id);
      if (!out.has(id)) out.set(id, []);
      out.get(id).push({
        idProduto: r.id_produto,
        produto: r.produto,
        ncm: r.ncm,
        quantidade: r.quantidade,
        valorUnitario: r.valor_unitario,
        lucroPercentual: r.lucro_percentual,
        valorExtra: r.valor_extra,
        total: r.total,
        totalUnidade: r.total_unidade,
        fornecedores: [],
      });
    }
  } catch (err) {
    console.error(err);
  }
  return out;
}

function freteDaVenda(venda) {
  if (!venda) return null;
  const partes = [venda.frete, venda.motoboy, venda.correios, venda.transportadora];
  if (partes.every((x) => x == null)) return null;
  return r2(partes.reduce((a, b) => a + (b ?? 0), 0));
}

function mesclarPlanilha(custo, venda) {
  if (!custo && !venda) return null;
  return {
    precoCusto: custo?.precoCusto ?? venda?.precoCusto ?? null,
    freteCompra: custo?.freteCompra ?? null,
    freteEnvio: custo?.freteEnvio ?? freteDaVenda(venda),
    brinde: custo?.brinde ?? venda?.brinde ?? null,
    royalties: custo?.royalties ?? null,
    valorNf: custo?.valorNf ?? venda?.valorNf ?? null,
  };
}

function aplicar(alvo, itensBrutos, planilha, freteLog) {
  const itens = (itensBrutos || []).map(custoDoItem);
  const comCusto = itens.filter((i) => i.custo != null);
  const comFreteF = itens.filter((i) => i.freteFornecedor != null);
  const custoItens = comCusto.length ? r2(comCusto.reduce((s, i) => s + i.custo, 0)) : null;
  const freteItens = comFreteF.length ? r2(comFreteF.reduce((s, i) => s + i.freteFornecedor, 0)) : null;
  const custoProdutos = custoItens ?? planilha?.precoCusto ?? null;
  const freteFornecedor = freteItens ?? planilha?.freteCompra ?? null;
  const valorFrete = freteLog ?? valorFreteDe(alvo.valorFrete) ?? planilha?.freteEnvio ?? null;
  const brinde = planilha?.brinde ?? null;
  const royalties = planilha?.royalties ?? null;
  const partes = [custoProdutos, freteFornecedor, valorFrete, brinde, royalties];
  const custoTotal = partes.some((x) => x != null) ? r2(partes.reduce((s, x) => s + (x ?? 0), 0)) : null;
  alvo.itens = itens;
  alvo.custoProdutos = custoProdutos;
  alvo.freteFornecedor = freteFornecedor;
  alvo.valorFrete = valorFrete;
  alvo.brinde = brinde;
  alvo.royalties = royalties;
  alvo.custoTotal = custoTotal;
  if (planilha) alvo.custos = planilha;
}

/** Acrescenta itens e custos em cada pedido da lista ou no detalhe (`pedido` = nº). */
export async function comValoresNaLogistica(out, principal) {
  if (!out || typeof out !== 'object') return out;
  const lista = Array.isArray(out.pedidos) ? out.pedidos : out.pedido != null ? [out] : [];
  if (!lista.length) return out;
  const ids = lista.map(idDe).filter(Number.isSafeInteger);
  const verPlanilha = veCustos(principal);
  const [mapaItens, mapaFrete, mapaCustos, mapaVendas, mapaVendaPed] = await Promise.all([
    itensPorPedido(ids),
    fretePorPedido(ids),
    verPlanilha ? custosPorPedido(ids) : Promise.resolve(new Map()),
    verPlanilha ? vendasPorPedido(ids) : Promise.resolve(new Map()),
    vendaPorPedido(ids),
  ]);
  for (const p of lista) {
    const id = idDe(p);
    const planilha = verPlanilha ? mesclarPlanilha(mapaCustos.get(id) ?? null, mapaVendas.get(id) ?? null) : null;
    const frete = mapaFrete.has(id) ? mapaFrete.get(id) : valorFreteDe(p.valorFrete);
    if (p.valor == null && mapaVendaPed.has(id)) p.valor = mapaVendaPed.get(id);
    aplicar(p, mapaItens.get(id) || [], planilha, frete);
  }
  return out;
}
