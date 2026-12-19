/**
 * Kanban (Trello #27): quadro de cards com colunas configuráveis, tags e filtros.
 *
 *   GET    /kanban                     quadro: colunas (com cards) + tags usadas. Filtros: busca, tag, responsavel, atrasados=1, coluna
 *   POST   /kanban/colunas             { nome, cor?, limite?, concluida? }  (entra no fim)
 *   PATCH  /kanban/colunas/:id         { nome?, cor?, limite?, concluida?, posicao? }  (posicao reordena)
 *   DELETE /kanban/colunas/:id         ?mover_para=<colunaId> leva os cards; sem isso, só apaga coluna vazia (409)
 *   POST   /kanban/cards               { colunaId, titulo, descricao?, tags?:[], responsavel?, prazo?, refTipo?, refId? }
 *   PATCH  /kanban/cards/:id           campos acima + posicao (mover/ordenar: { colunaId, posicao })
 *   DELETE /kanban/cards/:id
 *
 * limite = máximo de cards na coluna (WIP); passar do limite dá 409. concluida marca a coluna "pronto" (card atrasado só conta fora dela).
 * refTipo/refId ligam o card a algo do sistema (ex.: pedido, lead).
 */
import { query } from './db.js';
import { S, httpError, schemaUmaVez, texto, numero, data, dia, corpo, atualizar, num } from './fin-util.js';

export const garantirSchema = schemaUmaVez(`
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.kanban_coluna (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  cor TEXT NOT NULL DEFAULT '#0057F2',
  posicao INT NOT NULL DEFAULT 0,
  limite INT CHECK (limite IS NULL OR limite > 0),
  concluida BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS ${S}.kanban_card (
  id BIGSERIAL PRIMARY KEY,
  coluna_id BIGINT NOT NULL REFERENCES ${S}.kanban_coluna(id),
  titulo TEXT NOT NULL,
  descricao TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  responsavel TEXT,
  prazo DATE,
  ref_tipo TEXT,
  ref_id TEXT,
  posicao INT NOT NULL DEFAULT 0,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_kanban_card_col ON ${S}.kanban_card (coluna_id, posicao);
`, async () => {
  const { rows } = await query(`SELECT count(*)::int n FROM ${S}.kanban_coluna`);
  if (!rows[0].n) {
    await query(`INSERT INTO ${S}.kanban_coluna (nome, cor, posicao, concluida) VALUES
      ('A fazer','#6B7690',0,false),('Fazendo','#0057F2',1,false),('Feito','#16A36A',2,true)`);
  }
});

const colJson = (r) => ({ id: Number(r.id), nome: r.nome, cor: r.cor, posicao: r.posicao, limite: r.limite, concluida: r.concluida });
const cardJson = (r) => ({
  id: Number(r.id), colunaId: Number(r.coluna_id), titulo: r.titulo, descricao: r.descricao, tags: r.tags || [], responsavel: r.responsavel,
  prazo: dia(r.prazo), refTipo: r.ref_tipo, refId: r.ref_id, posicao: r.posicao,
});

const tags = (v) => {
  if (!Array.isArray(v)) throw httpError(400, 'tags deve ser uma lista');
  return [...new Set(v.map((t) => String(t).trim().toLowerCase()).filter(Boolean))].slice(0, 20);
};

async function quadro(q) {
  const { rows: cols } = await query(`SELECT * FROM ${S}.kanban_coluna ORDER BY posicao, id`);
  const w = ['true'], p = [];
  if (q.busca) { p.push(`%${q.busca.trim()}%`); w.push(`(titulo ILIKE $${p.length} OR descricao ILIKE $${p.length})`); }
  if (q.tag) { p.push(String(q.tag).toLowerCase()); w.push(`$${p.length} = ANY(tags)`); }
  if (q.responsavel) { p.push(q.responsavel); w.push(`responsavel = $${p.length}`); }
  if (q.coluna) { p.push(Number(q.coluna)); w.push(`coluna_id = $${p.length}`); }
  if (q.atrasados === '1') w.push(`prazo < CURRENT_DATE AND NOT EXISTS (SELECT 1 FROM ${S}.kanban_coluna c WHERE c.id=coluna_id AND c.concluida)`);
  const [{ rows: cards }, { rows: todas }, { rows: resp }] = await Promise.all([
    query(`SELECT * FROM ${S}.kanban_card WHERE ${w.join(' AND ')} ORDER BY posicao, id`, p),
    query(`SELECT t, count(*)::int n FROM ${S}.kanban_card, unnest(tags) t GROUP BY t ORDER BY t`),
    query(`SELECT DISTINCT responsavel FROM ${S}.kanban_card WHERE responsavel IS NOT NULL ORDER BY 1`),
  ]);
  const totais = await query(`SELECT coluna_id, count(*)::int n FROM ${S}.kanban_card GROUP BY 1`);
  const tot = new Map(totais.rows.map((r) => [Number(r.coluna_id), r.n]));
  return {
    fonte: 'fornetech · kanban',
    tags: todas.map((r) => ({ tag: r.t, n: r.n })),
    responsaveis: resp.map((r) => r.responsavel),
    colunas: cols.map((c) => ({ ...colJson(c), totalCards: tot.get(Number(c.id)) || 0, cards: cards.filter((k) => Number(k.coluna_id) === Number(c.id)).map(cardJson) })),
  };
}

function camposColuna(b, criar) {
  corpo(b);
  const o = {};
  if (criar || 'nome' in b) { const t = texto(b.nome); if (!t) throw httpError(400, 'nome é obrigatório'); o.nome = t; }
  if ('cor' in b) { if (!/^#[0-9a-f]{6}$/i.test(b.cor)) throw httpError(400, 'cor deve ser #rrggbb'); o.cor = b.cor; }
  if ('limite' in b) { const l = numero(b.limite, 'limite', { nulo: true }); if (l != null && (!Number.isInteger(l) || l < 1)) throw httpError(400, 'limite inválido'); o.limite = l; }
  if ('concluida' in b) o.concluida = Boolean(b.concluida);
  return o;
}

async function checarLimite(colunaId, ignorarCard) {
  const { rows } = await query(
    `SELECT c.limite, (SELECT count(*)::int FROM ${S}.kanban_card k WHERE k.coluna_id=c.id AND k.id IS DISTINCT FROM $2) n FROM ${S}.kanban_coluna c WHERE c.id=$1`,
    [colunaId, ignorarCard ?? null]);
  if (!rows[0]) throw httpError(400, 'coluna inexistente');
  if (rows[0].limite != null && rows[0].n >= rows[0].limite) throw httpError(409, `a coluna está no limite de ${rows[0].limite} card(s)`);
}

/** Reescreve as posições de uma coluna colocando o card em `pos` (0 = topo). */
async function posicionar(colunaId, cardId, pos) {
  const { rows } = await query(`SELECT id FROM ${S}.kanban_card WHERE coluna_id=$1 AND id<>$2 ORDER BY posicao, id`, [colunaId, cardId]);
  const ids = rows.map((r) => Number(r.id));
  ids.splice(Math.min(Math.max(pos, 0), ids.length), 0, cardId);
  await query(`UPDATE ${S}.kanban_card k SET posicao=v.p FROM (SELECT unnest($1::bigint[]) id, generate_series(0,$2) p) v WHERE k.id=v.id`, [ids, ids.length - 1]);
}

function camposCard(b, criar) {
  corpo(b);
  const o = {};
  if (criar || 'titulo' in b) { const t = texto(b.titulo); if (!t) throw httpError(400, 'titulo é obrigatório'); o.titulo = t; }
  if (criar || 'colunaId' in b) o.coluna_id = Math.floor(numero(b.colunaId, 'colunaId'));
  if ('descricao' in b) o.descricao = texto(b.descricao);
  if ('tags' in b) o.tags = tags(b.tags);
  if ('responsavel' in b) o.responsavel = texto(b.responsavel);
  if ('prazo' in b) o.prazo = data(b.prazo, 'prazo');
  if ('refTipo' in b) o.ref_tipo = texto(b.refTipo);
  if ('refId' in b) o.ref_id = texto(b.refId);
  return o;
}

export const KANBAN_ROTAS = [
  'GET /kanban', 'POST /kanban/colunas', 'PATCH /kanban/colunas/:id', 'DELETE /kanban/colunas/:id',
  'POST /kanban/cards', 'PATCH /kanban/cards/:id', 'DELETE /kanban/cards/:id',
];
export const ehRotaKanban = (p) => p === '/kanban' || p.startsWith('/kanban/');

export async function handleKanban(method, path, q, lerCorpo) {
  await garantirSchema();
  const [a, b, c] = path.split('/').filter(Boolean).slice(1);
  const id = num(b);
  if (!a) {
    if (method === 'GET') return quadro(q);
    throw httpError(405, 'method not allowed');
  }
  if (a === 'colunas') {
    if (!b && method === 'POST') {
      const o = camposColuna(await lerCorpo(), true);
      const { rows } = await query(
        `INSERT INTO ${S}.kanban_coluna (${Object.keys(o).join(',')}, posicao) VALUES (${Object.keys(o).map((_, i) => `$${i + 1}`).join(',')}, (SELECT COALESCE(max(posicao)+1,0) FROM ${S}.kanban_coluna)) RETURNING *`,
        Object.values(o));
      return { coluna: colJson(rows[0]) };
    }
    if (id && !c && method === 'PATCH') {
      const bd = await lerCorpo();
      const o = camposColuna(bd, false);
      if ('posicao' in bd) {
        const alvo = Math.floor(numero(bd.posicao, 'posicao'));
        const { rows } = await query(`SELECT id FROM ${S}.kanban_coluna WHERE id<>$1 ORDER BY posicao, id`, [id]);
        const ids = rows.map((r) => Number(r.id));
        ids.splice(Math.min(Math.max(alvo, 0), ids.length), 0, id);
        await query(`UPDATE ${S}.kanban_coluna k SET posicao=v.p FROM (SELECT unnest($1::bigint[]) id, generate_series(0,$2) p) v WHERE k.id=v.id`, [ids, ids.length - 1]);
      }
      if (Object.keys(o).length) await atualizar('kanban_coluna', id, o);
      const { rows } = await query(`SELECT * FROM ${S}.kanban_coluna WHERE id=$1`, [id]);
      if (!rows[0]) throw httpError(404, 'coluna não encontrada');
      return { coluna: colJson(rows[0]) };
    }
    if (id && !c && method === 'DELETE') {
      const { rows: n } = await query(`SELECT count(*)::int n FROM ${S}.kanban_card WHERE coluna_id=$1`, [id]);
      if (n[0].n) {
        const dest = num(q.mover_para);
        if (!dest || dest === id) throw httpError(409, `a coluna tem ${n[0].n} card(s): informe mover_para=<colunaId> ou esvazie antes`);
        await checarLimite(dest);
        await query(`UPDATE ${S}.kanban_card SET coluna_id=$2, posicao=posicao+100000 WHERE coluna_id=$1`, [id, dest]);
      }
      const r = await query(`DELETE FROM ${S}.kanban_coluna WHERE id=$1`, [id]);
      if (!r.rowCount) throw httpError(404, 'coluna não encontrada');
      return { ok: true };
    }
    if (!id && !b) throw httpError(405, 'method not allowed');
    return null;
  }
  if (a === 'cards') {
    if (!b && method === 'POST') {
      const o = camposCard(await lerCorpo(), true);
      await checarLimite(o.coluna_id);
      const { rows } = await query(
        `INSERT INTO ${S}.kanban_card (${Object.keys(o).join(',')}) VALUES (${Object.keys(o).map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`,
        Object.values(o));
      await posicionar(o.coluna_id, Number(rows[0].id), 1e9);
      return { card: cardJson(rows[0]) };
    }
    if (id && !c && method === 'PATCH') {
      const bd = await lerCorpo();
      const o = camposCard(bd, false);
      const { rows: at } = await query(`SELECT coluna_id FROM ${S}.kanban_card WHERE id=$1`, [id]);
      if (!at[0]) throw httpError(404, 'card não encontrado');
      const trocou = o.coluna_id != null && Number(o.coluna_id) !== Number(at[0].coluna_id);
      if (trocou) await checarLimite(o.coluna_id, id);
      if (Object.keys(o).length) await atualizar('kanban_card', id, { ...o, atualizado_em: new Date() });
      if ('posicao' in bd || trocou) await posicionar(o.coluna_id ?? Number(at[0].coluna_id), id, 'posicao' in bd ? Math.floor(numero(bd.posicao, 'posicao')) : 1e9);
      const { rows } = await query(`SELECT * FROM ${S}.kanban_card WHERE id=$1`, [id]);
      return { card: cardJson(rows[0]) };
    }
    if (id && !c && method === 'DELETE') {
      const r = await query(`DELETE FROM ${S}.kanban_card WHERE id=$1`, [id]);
      if (!r.rowCount) throw httpError(404, 'card não encontrado');
      return { ok: true };
    }
    if (!id && !b) throw httpError(405, 'method not allowed');
  }
  return null;
}
