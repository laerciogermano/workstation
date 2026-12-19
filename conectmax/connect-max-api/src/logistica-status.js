/**
 * Status da logística vem do Ped. Checklist (pós-venda), não do cartão do portal.
 * Trello Fornetech "ajustar logistica api": ninguém muda status na logística; quem marca
 * comprado/chegou/NF/boleto/enviado/recebido é o checklist, e a logística só reflete.
 *
 *   aguardando_compra, aguardando_chegada  → Aguardando material
 *   emitir_nf                              → Em separação  (tudo chegou, falta a NF)
 *   emitir_boleto, enviar_cliente          → Faturado      (NF emitida)
 *   aguardando_cliente                     → Enviado
 *   concluido                              → Entregue
 *
 * Pedido ainda fora do checklist, sem itens lidos ou com o banco indisponível mantém o status do
 * portal (`statusFonte: 'portal'`). O status original fica sempre em `statusPortal`.
 */
import { query } from './db.js';
import { lockedFranquiaId } from './franquia.js';
import { montar } from './pos-venda-regras.js';

export const STATUS_DA_ETAPA = {
  aguardando_compra: 'Aguardando material',
  aguardando_chegada: 'Aguardando material',
  emitir_nf: 'Em separação',
  emitir_boleto: 'Faturado',
  enviar_cliente: 'Faturado',
  aguardando_cliente: 'Enviado',
  concluido: 'Entregue',
};

/** @returns {Promise<Map<number,{status:string,etapa:string}>>} vazio se o checklist não está disponível */
export async function statusPorPedido(ids) {
  const lista = [...new Set(ids.map(Number).filter(Number.isSafeInteger))];
  const out = new Map();
  if (!lista.length) return out;
  let rows;
  try {
    ({ rows } = await query(
      `SELECT * FROM pos_venda.checklist WHERE franquia_id = $1 AND pedido_id = ANY($2::bigint[])`,
      [lockedFranquiaId(), lista],
    ));
  } catch (err) {
    if (err.code !== '42P01') console.error(err); // 42P01: checklist ainda não criado
    return out;
  }
  for (const r of rows) {
    if (!r.itens) continue; // itens não lidos: a etapa seria "sem itens", não é confiável
    const { etapa } = montar(r);
    if (STATUS_DA_ETAPA[etapa]) out.set(Number(r.pedido_id), { status: STATUS_DA_ETAPA[etapa], etapa });
  }
  return out;
}

/** Troca `status` pelo do checklist em cada item de `pedidos` (muta e devolve). */
export async function comStatusDoChecklist(pedidos) {
  const mapa = await statusPorPedido(pedidos.map((p) => p.pedido));
  for (const p of pedidos) {
    const c = mapa.get(Number(p.pedido));
    p.statusPortal = p.status ?? null;
    if (c) {
      p.status = c.status;
      p.etapa = c.etapa;
    }
    p.statusFonte = c ? 'checklist' : 'portal';
  }
  return pedidos;
}

/** O mesmo para o detalhe de um pedido. */
export async function comStatusDoChecklistDetalhe(corpo) {
  const [c] = await comStatusDoChecklist([{ pedido: corpo.pedido, status: corpo.status ?? null }]);
  return { ...corpo, status: c.status, statusPortal: c.statusPortal, statusFonte: c.statusFonte, ...(c.etapa ? { etapa: c.etapa } : {}) };
}

export const contarPorStatus = (pedidos) => {
  const out = {};
  for (const p of pedidos) out[p.status || 'desconhecido'] = (out[p.status || 'desconhecido'] || 0) + 1;
  return out;
};
