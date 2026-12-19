/** Utilitários comuns dos módulos próprios da Fornetech (capital, cartões, leads, kanban). */
import { query } from './db.js';

export const S = 'fornetech';

export const httpError = (status, message) => Object.assign(new Error(message), { status, expose: true });

/** Cria a rotina "garantir schema" (roda o DDL uma vez; tenta de novo se falhar). */
export function schemaUmaVez(ddl, depois) {
  let pronto = null;
  return () => {
    pronto ??= query(ddl)
      .then(() => depois?.())
      .catch((e) => {
        pronto = null;
        throw e;
      });
    return pronto;
  };
}

export const n2 = (v) => (v == null ? null : Math.round(Number(v) * 100) / 100);
export const texto = (v) => (v == null ? null : String(v).trim() || null);

export const dia = (d) => {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

export function numero(v, campo, { nulo = false } = {}) {
  if (v == null || v === '') {
    if (nulo) return null;
    throw httpError(400, `${campo} é obrigatório`);
  }
  const x = typeof v === 'string' ? Number(v.replace(/R\$|\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) : Number(v);
  if (!Number.isFinite(x)) throw httpError(400, `${campo} inválido`);
  return x;
}

export function data(v, campo, { nulo = true } = {}) {
  if (v == null || v === '') {
    if (nulo) return null;
    throw httpError(400, `${campo} é obrigatório`);
  }
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/) || String(v).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) throw httpError(400, `${campo} deve ser aaaa-mm-dd ou dd/mm/aaaa`);
  const iso = m[1].length === 4 ? `${m[1]}-${m[2]}-${m[3]}` : `${m[3]}-${m[2]}-${m[1]}`;
  if (Number.isNaN(Date.parse(iso))) throw httpError(400, `${campo} inválido`);
  return iso;
}

export function mes(v, campo = 'mes') {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(v ?? ''))) throw httpError(400, `${campo} deve ser aaaa-mm`);
  return String(v);
}

export function corpo(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw httpError(400, 'corpo deve ser um objeto JSON');
  return b;
}

/** UPDATE dinâmico: sets = { coluna: valor }. */
export async function atualizar(tabela, id, sets, returning = '*') {
  const k = Object.keys(sets);
  if (!k.length) throw httpError(400, 'nenhum campo para alterar');
  const { rows } = await query(
    `UPDATE ${S}.${tabela} SET ${k.map((c, i) => `${c}=$${i + 2}`).join(',')} WHERE id=$1 RETURNING ${returning}`,
    [id, ...k.map((c) => sets[c])],
  );
  if (!rows[0]) throw httpError(404, 'não encontrado');
  return rows[0];
}

export async function inserir(tabela, sets, returning = '*') {
  const k = Object.keys(sets);
  const { rows } = await query(
    `INSERT INTO ${S}.${tabela} (${k.join(',')}) VALUES (${k.map((_, i) => `$${i + 1}`).join(',')}) RETURNING ${returning}`,
    k.map((c) => sets[c]),
  );
  return rows[0];
}

export async function apagar(tabela, id) {
  const { rowCount } = await query(`DELETE FROM ${S}.${tabela} WHERE id=$1`, [id]);
  if (!rowCount) throw httpError(404, 'não encontrado');
  return { ok: true };
}

export const num = (s) => (/^\d+$/.test(s ?? '') ? Number(s) : null);
export const pagina = (q, padrao = 100, max = 500) => {
  const limite = Math.min(Math.max(Math.floor(Number(q.limite)) || padrao, 1), max);
  const pg = Math.max(Math.floor(Number(q.pagina)) || 1, 1);
  return { limite, pagina: pg, offset: (pg - 1) * limite };
};
