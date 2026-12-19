/**
 * Contas a pagar do portal (`?page=contasapagar`).
 * Royalties da franquia entram aqui, categoria ROYALTIES — não no pedido.
 *
 * Caminho inverso: apagar este arquivo e as rotas `/contas-a-pagar` e `/royalties`.
 */
import {
  dataValueRows,
  parseMoney,
  parseStatus,
  stripTags,
  tdHtmls,
} from './html-utils.js';

export function parseCategoriasContasAPagar(html) {
  const select = String(html).match(
    /<select\b[^>]*name=["']id_categoria["'][^>]*>[\s\S]*?<\/select>/i,
  );
  if (!select) return [];
  return [...select[0].matchAll(/<option\b[^>]*value=["'](\d+)["'][^>]*>([\s\S]*?)<\/option>/gi)]
    .map((m) => ({ id: Number(m[1]), nome: stripTags(m[2]) }))
    .filter((c) => c.id > 0 && c.nome);
}

export function parseContasAPagarHtml(html) {
  const out = [];
  for (const row of dataValueRows(html)) {
    const valorAttr = row.attrs.match(/valor=["']([^"']+)["']/i);
    const tds = tdHtmls(row.inner);
    const valorTexto = tds[7] ? stripTags(tds[7]) : null;
    out.push({
      id: row.id,
      status: parseStatus(row.inner),
      vencimento: tds[3] ? stripTags(tds[3]) : null,
      categoria: tds[4] ? stripTags(tds[4]) : null,
      titulo: tds[5] ? stripTags(tds[5]) : null,
      descricao: tds[6] ? stripTags(tds[6]) || null : null,
      valor: valorAttr ? Number(valorAttr[1]) : parseMoney(valorTexto),
      valorTexto,
    });
  }
  return out;
}

export const ehRoyalties = (c) => /^royalties$/i.test(String(c?.categoria || c?.nome || ''));
