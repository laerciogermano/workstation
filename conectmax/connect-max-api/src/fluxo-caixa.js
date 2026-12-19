/**
 * Fluxo de caixa previsto (Trello: "criar api e visualizacao frontend do fluxo previsto"; planilha "Fluxo Previsto 2025").
 * Dados próprios no Postgres: um lançamento por dia, tipo (entrada|saida) e categoria. Compara com o extrato bancário (/transacoes).
 *
 *   GET    /fluxo-caixa                lançamentos: de, ate, tipo, categoria, busca, pagina, limite
 *   GET    /fluxo-caixa/resumo         de, ate → porMes (previsto × real, saldo e saldo acumulado), porCategoria, totais
 *   GET    /fluxo-caixa/dias?mes=aaaa-mm   dia a dia do mês (entradas, saídas, saldo, acumulado)
 *   POST   /fluxo-caixa                { data, tipo, categoria, valor, descricao? }  ou { lancamentos:[…] } (até 5000; repetir não duplica)
 *   PATCH  /fluxo-caixa/:id · DELETE /fluxo-caixa/:id
 *
 * "real" vem de fornetech.transacao_bancaria (entradas = valores positivos; saídas = negativos), exceto categorias de transferência
 * (intercompany e sócios), que não são receita nem custo da operação. Se o extrato não foi importado, real = 0.
 */
import { query } from './db.js';
import { garantirSchema as schemaTransacoes } from './transacoes.js';
import { S, httpError, schemaUmaVez, n2, dia, texto, numero, data, corpo, atualizar, apagar, num, pagina } from './fin-util.js';

export const garantirSchema = schemaUmaVez(`
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.fluxo_lancamento (
  id BIGSERIAL PRIMARY KEY,
  data DATE NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada','saida')),
  categoria TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  valor NUMERIC(14,2) NOT NULL CHECK (valor >= 0),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fluxo_lanc ON ${S}.fluxo_lancamento (data, tipo, categoria, descricao, valor);
CREATE INDEX IF NOT EXISTS idx_fluxo_data ON ${S}.fluxo_lancamento (data);
`);

const json = (r) => ({ id: Number(r.id), data: dia(r.data), tipo: r.tipo, categoria: r.categoria, descricao: r.descricao, valor: n2(r.valor) });

function campos(b, criar) {
  corpo(b);
  const o = {};
  if (criar || 'data' in b) o.data = data(b.data, 'data', { nulo: false });
  if (criar || 'tipo' in b) {
    if (!['entrada', 'saida'].includes(b.tipo)) throw httpError(400, 'tipo deve ser entrada ou saida');
    o.tipo = b.tipo;
  }
  if (criar || 'categoria' in b) {
    const c = texto(b.categoria);
    if (!c) throw httpError(400, 'categoria é obrigatória');
    o.categoria = c;
  }
  if ('descricao' in b) o.descricao = texto(b.descricao) ?? '';
  if (criar || 'valor' in b) {
    const v = numero(b.valor, 'valor');
    if (v < 0) throw httpError(400, 'valor deve ser positivo (o tipo diz se entra ou sai)');
    o.valor = v;
  }
  return o;
}

function filtros(q) {
  const w = ['true'], p = [];
  const add = (sql, v) => { p.push(v); w.push(sql.replace('?', `$${p.length}`)); };
  if (q.de) add('data >= ?', data(q.de, 'de'));
  if (q.ate) add('data <= ?', data(q.ate, 'ate'));
  if (q.tipo) add('tipo = ?', q.tipo);
  if (q.categoria) add('categoria = ?', q.categoria);
  if (q.busca) {
    p.push(`%${q.busca.trim()}%`);
    w.push(`(descricao ILIKE $${p.length} OR categoria ILIKE $${p.length})`);
  }
  return { cond: w.join(' AND '), p };
}

async function listar(q) {
  const { cond, p } = filtros(q), pg = pagina(q);
  const [{ rows: t }, { rows }] = await Promise.all([
    query(`SELECT count(*)::int n, COALESCE(sum(valor) FILTER (WHERE tipo='entrada'),0) e, COALESCE(sum(valor) FILTER (WHERE tipo='saida'),0) s FROM ${S}.fluxo_lancamento WHERE ${cond}`, p),
    query(`SELECT * FROM ${S}.fluxo_lancamento WHERE ${cond} ORDER BY data DESC, tipo, id DESC LIMIT ${pg.limite} OFFSET ${pg.offset}`, p),
  ]);
  return {
    fonte: 'fornetech · fluxo-caixa', pagina: pg.pagina, totalPaginas: Math.max(1, Math.ceil(t[0].n / pg.limite)), totalRegistros: t[0].n,
    totalEntradas: n2(t[0].e), totalSaidas: n2(t[0].s), saldo: n2(t[0].e - t[0].s), lancamentos: rows.map(json),
  };
}

// transferência entre contas/sócios não é entrada nem saída da operação
const REAL = `FROM ${S}.transacao_bancaria t LEFT JOIN ${S}.categoria_transacao c ON c.id=t.categoria_id WHERE COALESCE(c.grupo,'') <> 'transferencia'`;

async function resumo(q) {
  await schemaTransacoes();
  const { cond, p } = filtros({ de: q.de, ate: q.ate });
  const rp = [], rw = [];
  if (q.de) { rp.push(data(q.de, 'de')); rw.push(`t.data >= $${rp.length}`); }
  if (q.ate) { rp.push(data(q.ate, 'ate')); rw.push(`t.data <= $${rp.length}`); }
  const [mes, real, cat] = await Promise.all([
    query(`SELECT to_char(data,'YYYY-MM') mes, COALESCE(sum(valor) FILTER (WHERE tipo='entrada'),0) e, COALESCE(sum(valor) FILTER (WHERE tipo='saida'),0) s
             FROM ${S}.fluxo_lancamento WHERE ${cond} GROUP BY 1`, p),
    query(`SELECT to_char(t.data,'YYYY-MM') mes, COALESCE(sum(t.valor) FILTER (WHERE t.valor>0),0) e, COALESCE(-sum(t.valor) FILTER (WHERE t.valor<0),0) s
             ${REAL}${rw.map((x) => ' AND ' + x).join('')} GROUP BY 1`, rp),
    query(`SELECT tipo, categoria, sum(valor) total, count(*)::int n FROM ${S}.fluxo_lancamento WHERE ${cond} GROUP BY 1,2 ORDER BY 1, 3 DESC`, p),
  ]);
  const m = new Map();
  const vazio = (k) => ({ mes: k, previstoEntradas: 0, previstoSaidas: 0, realEntradas: 0, realSaidas: 0 });
  for (const r of mes.rows) Object.assign(m.get(r.mes) ?? m.set(r.mes, vazio(r.mes)).get(r.mes), { previstoEntradas: n2(r.e), previstoSaidas: n2(r.s) });
  for (const r of real.rows) Object.assign(m.get(r.mes) ?? m.set(r.mes, vazio(r.mes)).get(r.mes), { realEntradas: n2(r.e), realSaidas: n2(r.s) });
  let acc = 0;
  const porMes = [...m.values()].sort((a, b) => a.mes.localeCompare(b.mes)).map((x) => {
    const saldo = n2(x.previstoEntradas - x.previstoSaidas);
    acc = n2(acc + saldo);
    return { ...x, saldoPrevisto: saldo, saldoAcumuladoPrevisto: acc, saldoReal: n2(x.realEntradas - x.realSaidas) };
  });
  const soma = (k) => n2(porMes.reduce((s, x) => s + x[k], 0));
  return {
    fonte: 'fornetech · fluxo-caixa',
    totais: Object.fromEntries(['previstoEntradas', 'previstoSaidas', 'saldoPrevisto', 'realEntradas', 'realSaidas', 'saldoReal'].map((k) => [k, soma(k)])),
    porMes,
    porCategoria: cat.rows.map((r) => ({ tipo: r.tipo, categoria: r.categoria, total: n2(r.total), lancamentos: r.n })),
  };
}

async function dias(q) {
  if (!/^\d{4}-\d{2}$/.test(q.mes ?? '')) throw httpError(400, 'mes deve ser aaaa-mm');
  const { rows } = await query(
    `SELECT data, COALESCE(sum(valor) FILTER (WHERE tipo='entrada'),0) e, COALESCE(sum(valor) FILTER (WHERE tipo='saida'),0) s
       FROM ${S}.fluxo_lancamento WHERE to_char(data,'YYYY-MM')=$1 GROUP BY 1 ORDER BY 1`, [q.mes]);
  let acc = 0;
  return {
    fonte: 'fornetech · fluxo-caixa', mes: q.mes,
    dias: rows.map((r) => { const saldo = n2(r.e - r.s); acc = n2(acc + saldo); return { data: dia(r.data), entradas: n2(r.e), saidas: n2(r.s), saldo, acumulado: acc }; }),
  };
}

const dup = (e) => (e.code === '23505' ? httpError(409, 'já existe um lançamento igual') : e);
const ins = (c, ret = '') => {
  const k = Object.keys(c);
  return [`INSERT INTO ${S}.fluxo_lancamento (${k.join(',')}) VALUES (${k.map((_, i) => `$${i + 1}`).join(',')})`, k.map((x) => c[x])];
};

export const FLUXO_ROTAS = ['GET /fluxo-caixa', 'GET /fluxo-caixa/resumo', 'GET /fluxo-caixa/dias', 'POST /fluxo-caixa', 'PATCH /fluxo-caixa/:id', 'DELETE /fluxo-caixa/:id'];
export const ehRotaFluxo = (p) => p === '/fluxo-caixa' || p.startsWith('/fluxo-caixa/');

export async function handleFluxo(method, path, q, lerCorpo) {
  await garantirSchema();
  const [a, b] = path.split('/').filter(Boolean).slice(1);
  try {
    if (!a) {
      if (method === 'GET') return listar(q);
      if (method === 'POST') {
        const bd = corpo(await lerCorpo());
        if (Array.isArray(bd.lancamentos)) {
          if (bd.lancamentos.length > 5000) throw httpError(413, 'máximo de 5000 lançamentos por envio');
          let novos = 0, jaExistiam = 0;
          for (const l of bd.lancamentos) {
            const [sql, par] = ins(campos({ descricao: '', ...l }, true));
            (await query(sql + ' ON CONFLICT DO NOTHING', par)).rowCount ? novos++ : jaExistiam++;
          }
          return { novos, jaExistiam };
        }
        const [sql, par] = ins(campos({ descricao: '', ...bd }, true));
        const { rows } = await query(sql + ' RETURNING *', par);
        return { lancamento: json(rows[0]) };
      }
    } else if (a === 'resumo' && method === 'GET') return resumo(q);
    else if (a === 'dias' && method === 'GET') return dias(q);
    else if (num(a) && !b) {
      if (method === 'PATCH') return { lancamento: json(await atualizar('fluxo_lancamento', num(a), campos(await lerCorpo(), false))) };
      if (method === 'DELETE') return apagar('fluxo_lancamento', num(a));
    } else return null;
  } catch (e) {
    throw dup(e);
  }
  throw httpError(405, 'method not allowed');
}
