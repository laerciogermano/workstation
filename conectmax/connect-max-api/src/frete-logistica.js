/**
 * Cruza o valor do frete da Logística (portal_franqueado.recurso, tipo logistica_detalhe)
 * nas vendas e nos pedidos. Uma consulta por lote de ids — o front não busca /logistica/{id}.
 *
 * valorFrete vem do JSON gravado por GET /logistica/:id (número ou texto "R$ 42,76").
 * Sem detalhe sincronizado → null.
 */
import { query } from './db.js';
import { lockedFranquiaId } from './franquia.js';

const r2 = (v) => Math.round(v * 100) / 100;

/** Número vindo do JSON da Logística: 42.76, "42.76", "R$ 1.106,63"; CIF/FOB → null */
export function valorFreteDe(v) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? r2(v) : null;
  if (typeof v === 'object') return valorFreteDe(v.valor ?? v.total ?? v.preco ?? v.frete);
  const s = String(v).replace(/R\$|\s|\u00a0/g, '');
  if (!/^-?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const n = /,/.test(s) || /^-?\d{1,3}(\.\d{3})+$/.test(s)
    ? +s.replace(/\./g, '').replace(',', '.')
    : +s;
  return Number.isFinite(n) ? r2(n) : null;
}

const idDe = (p) => Number(p?.pedido ?? p?.id ?? p?.numero);

/** @returns {Promise<Map<number, number|null>>} só ids que têm linha em logistica_detalhe */
export async function fretePorPedido(ids) {
  const lista = [...new Set(ids.map(Number).filter(Number.isSafeInteger))];
  const out = new Map();
  if (!lista.length) return out;
  try {
    const { rows } = await query(
      `SELECT chave, payload->'valorFrete' AS valor
       FROM portal_franqueado.recurso
       WHERE franquia_id=$1 AND tipo='logistica_detalhe' AND chave = ANY($2::text[])`,
      [lockedFranquiaId(), lista.map(String)],
    );
    for (const r of rows) out.set(Number(r.chave), valorFreteDe(r.valor));
  } catch (err) {
    console.error(err);
  }
  return out;
}

export async function comFreteNasVendas(vendas) {
  if (!Array.isArray(vendas) || !vendas.length) return vendas;
  const mapa = await fretePorPedido(vendas.map((v) => v.pedido));
  for (const v of vendas) v.valorFrete = mapa.has(Number(v.pedido)) ? mapa.get(Number(v.pedido)) : null;
  return vendas;
}

export async function comFreteNaVenda(venda) {
  if (!venda || typeof venda !== 'object') return venda;
  await comFreteNasVendas([venda]);
  return venda;
}

/** Acrescenta `valorFrete` em cada pedido da lista ou do detalhe. */
export async function comFreteNosPedidos(out) {
  if (!out || typeof out !== 'object') return out;
  const itens = Array.isArray(out.pedidos) ? out.pedidos : out.pedido && typeof out.pedido === 'object' ? [out.pedido] : [];
  if (!itens.length) return out;
  const mapa = await fretePorPedido(itens.map(idDe));
  for (const p of itens) {
    const id = idDe(p);
    p.valorFrete = mapa.has(id) ? mapa.get(id) : null;
  }
  return out;
}

export async function valorFreteDoPedido(pedido) {
  const mapa = await fretePorPedido([pedido]);
  const id = Number(pedido);
  return mapa.has(id) ? mapa.get(id) : null;
}
