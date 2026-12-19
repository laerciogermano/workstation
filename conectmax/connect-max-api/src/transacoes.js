/**
 * Transações bancárias: ligam cada movimento do banco a um pedido (frete, compra de produto,
 * recebimento do cliente) e alimentam o custo fixo/variável da operação (aluguel etc.).
 *
 *   POST  /transacoes/importar            { conta, csv } (extrato Inter) ou { conta, transacoes:[{data,descricao,valor,saldo?}] }
 *   GET   /transacoes                     lista (período, categoria, grupo, sem_categoria, sem_pedido, pedido, sentido, busca)
 *   GET   /transacoes/:id                 uma transação, com pedidos vinculados
 *   PATCH /transacoes/:id                 { categoriaId, observacao }
 *   PUT   /transacoes/:id/pedidos         { pedidos:[{ pedidoId, valor? }] } substitui os vínculos
 *   GET   /transacoes/:id/sugestoes       pedidos prováveis (valor igual ou cliente no nome)
 *   GET   /transacoes/pedidos/:id         tudo que o banco mostra de um pedido + margem real
 *   GET   /transacoes/custos              fixo × variável por categoria e por mês
 *   GET|POST|PATCH /transacoes/categorias · GET|POST|DELETE /transacoes/regras · POST /transacoes/recategorizar
 *
 * Valor: positivo = entrada, negativo = saída. Reimportar o mesmo extrato não duplica.
 */
import { createHash } from 'node:crypto';
import { getPool, query } from './db.js';
import { lockedFranquiaId } from './franquia.js';

const S = 'fornetech';
let pronto = null;

/* ----------------------------------------------------- categorias e regras */

// [nome, grupo, custo ('fixo'|'variavel'|null), noResultado, vinculavelPedido]
export const CATEGORIAS_PADRAO = [
  ['Receita de pedidos', 'receita', null, true, true],
  ['Frete', 'custo_pedido', 'variavel', true, true],
  ['Compra de produto', 'custo_pedido', 'variavel', true, true],
  ['Comissão de vendedor', 'custo_pedido', 'variavel', true, true],
  ['Impostos sobre venda', 'custo_pedido', 'variavel', true, true],
  ['Aluguel', 'operacional', 'fixo', true, false],
  ['Salários e pró-labore', 'operacional', 'fixo', true, false],
  ['Sistemas, serviços e consultoria', 'operacional', 'fixo', true, false],
  ['Contabilidade', 'operacional', 'fixo', true, false],
  ['Energia, água e internet', 'operacional', 'fixo', true, false],
  ['Combustível', 'operacional', 'variavel', true, false],
  ['Tarifas bancárias', 'operacional', 'variavel', true, false],
  ['Bancos, cartões e financiamentos', 'financeiro', null, true, false],
  ['Câmbio e cripto', 'financeiro', null, false, false],
  ['Intercompany (grupo Conect)', 'transferencia', null, false, false],
  ['Sócios (aportes e retiradas)', 'transferencia', null, false, false],
  ['Devoluções e estornos', 'ajuste', null, true, false],
  ['Outros', 'outros', null, true, false],
];

// [padrao (em maiúsculas, dentro da descrição), sentido, categoria, prioridade]
export const REGRAS_PADRAO = [
  ['ESTORNO', null, 'Devoluções e estornos', 5],
  ['PIX ENVIADO DEVOLVIDO', null, 'Devoluções e estornos', 5],
  ['CONECT', null, 'Intercompany (grupo Conect)', 10],
  ['LAERCIO GERMANO', null, 'Sócios (aportes e retiradas)', 10],
  ['HOSANA', null, 'Sócios (aportes e retiradas)', 10],
  ['MARCELLO', 'entrada', 'Sócios (aportes e retiradas)', 10],
  ['WITZKI', 'entrada', 'Sócios (aportes e retiradas)', 10],
  ['GILSON', 'entrada', 'Sócios (aportes e retiradas)', 10],
  ['BOLETO DE COBRANCA RECEBIDO', 'entrada', 'Receita de pedidos', 20],
  ['CORREIOS', 'saida', 'Frete', 20],
  ['CARGO', 'saida', 'Frete', 20],
  ['TRANSPORT', 'saida', 'Frete', 20],
  ['JADLOG', 'saida', 'Frete', 20],
  ['RODONAVES', 'saida', 'Frete', 20],
  ['AGUIA BRANCA', 'saida', 'Frete', 20],
  ['JAMEF', 'saida', 'Frete', 20],
  ['LOGISTICA', 'saida', 'Frete', 20],
  ['POSTO', 'saida', 'Combustível', 20],
  ['COMBUSTIVE', 'saida', 'Combustível', 20],
  ['SANTANDER', 'saida', 'Bancos, cartões e financiamentos', 20],
  ['URBANO', 'saida', 'Bancos, cartões e financiamentos', 20],
  ['RANDON', 'saida', 'Bancos, cartões e financiamentos', 20],
  ['NU PAGAMENTOS', 'saida', 'Bancos, cartões e financiamentos', 20],
  ['BANCO DO BRASIL', 'saida', 'Bancos, cartões e financiamentos', 20],
  ['LUIZACRED', 'saida', 'Bancos, cartões e financiamentos', 20],
  ['PAGALEVE', 'saida', 'Bancos, cartões e financiamentos', 20],
  ['EXCHANGE', 'saida', 'Câmbio e cripto', 20],
  ['TROCA COIN', 'saida', 'Câmbio e cripto', 20],
  ['CARVALHO SERVICOS', 'saida', 'Sistemas, serviços e consultoria', 20],
  ['BC SERVICOS', 'saida', 'Sistemas, serviços e consultoria', 20],
  ['ANALISARE', 'saida', 'Sistemas, serviços e consultoria', 20],
  ['SAFE2PAY', 'saida', 'Sistemas, serviços e consultoria', 20],
  ['PAGAR ME', 'saida', 'Sistemas, serviços e consultoria', 20],
  ['CONSULTORIA', 'saida', 'Sistemas, serviços e consultoria', 20],
  ['ALUGUEL', 'saida', 'Aluguel', 20],
  ['TARIFA', 'saida', 'Tarifas bancárias', 20],
  ['AMAZON', 'saida', 'Compra de produto', 30],
  ['MAGALU', 'saida', 'Compra de produto', 30],
  ['KALUNGA', 'saida', 'Compra de produto', 30],
  ['MARKETPLACE', 'saida', 'Compra de produto', 30],
  ['LTDA', 'saida', 'Compra de produto', 90],
  ['PIX RECEBIDO', 'entrada', 'Receita de pedidos', 90],
  ['TRANSFERENCIA RECEBIDA', 'entrada', 'Receita de pedidos', 90],
];

const DDL = `
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.categoria_transacao (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  grupo TEXT NOT NULL,
  custo TEXT CHECK (custo IN ('fixo','variavel')),
  no_resultado BOOLEAN NOT NULL DEFAULT true,
  vinculavel_pedido BOOLEAN NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_categoria_transacao_nome ON ${S}.categoria_transacao (lower(nome));
CREATE TABLE IF NOT EXISTS ${S}.regra_categoria (
  id BIGSERIAL PRIMARY KEY,
  padrao TEXT NOT NULL,
  sentido TEXT CHECK (sentido IN ('entrada','saida')),
  categoria_id BIGINT NOT NULL REFERENCES ${S}.categoria_transacao(id) ON DELETE CASCADE,
  prioridade INTEGER NOT NULL DEFAULT 50,
  UNIQUE (padrao, sentido, categoria_id)
);
CREATE TABLE IF NOT EXISTS ${S}.transacao_bancaria (
  id BIGSERIAL PRIMARY KEY,
  conta TEXT NOT NULL,
  data DATE NOT NULL,
  descricao TEXT NOT NULL,
  contraparte TEXT,
  valor NUMERIC(14,2) NOT NULL,
  saldo NUMERIC(14,2),
  hash TEXT NOT NULL UNIQUE,
  categoria_id BIGINT REFERENCES ${S}.categoria_transacao(id),
  categoria_origem TEXT CHECK (categoria_origem IN ('regra','manual')),
  observacao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_transacao_data ON ${S}.transacao_bancaria (data DESC);
CREATE INDEX IF NOT EXISTS idx_transacao_categoria ON ${S}.transacao_bancaria (categoria_id);
CREATE TABLE IF NOT EXISTS ${S}.transacao_pedido (
  transacao_id BIGINT NOT NULL REFERENCES ${S}.transacao_bancaria(id) ON DELETE CASCADE,
  pedido_id BIGINT NOT NULL,
  valor NUMERIC(14,2) NOT NULL CHECK (valor > 0),
  PRIMARY KEY (transacao_id, pedido_id)
);
CREATE INDEX IF NOT EXISTS idx_transacao_pedido ON ${S}.transacao_pedido (pedido_id);
`;

export function garantirSchema() {
  pronto ??= (async () => {
    await query(DDL);
    for (const [nome, grupo, custo, noRes, vinc] of CATEGORIAS_PADRAO) {
      await query(
        `INSERT INTO ${S}.categoria_transacao (nome, grupo, custo, no_resultado, vinculavel_pedido)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (lower(nome)) DO NOTHING`,
        [nome, grupo, custo, noRes, vinc],
      );
    }
    for (const [padrao, sentido, cat, prio] of REGRAS_PADRAO) {
      await query(
        `INSERT INTO ${S}.regra_categoria (padrao, sentido, categoria_id, prioridade)
         SELECT $1,$2,id,$4 FROM ${S}.categoria_transacao WHERE lower(nome)=lower($3)
         ON CONFLICT DO NOTHING`,
        [padrao, sentido, cat, prio],
      );
    }
  })().catch((e) => {
    pronto = null;
    throw e;
  });
  return pronto;
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status, expose: true });
}

/* ------------------------------------------------------------- utilidades */

const n2 = (v) => (v == null ? null : Math.round(Number(v) * 100) / 100);
const dia = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

function dataIso(v, campo) {
  const m = String(v ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/) || String(v ?? '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) throw httpError(400, `${campo} deve ser aaaa-mm-dd ou dd/mm/aaaa`);
  const iso = m[1].length === 4 ? `${m[1]}-${m[2]}-${m[3]}` : `${m[3]}-${m[2]}-${m[1]}`;
  if (new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) !== iso) throw httpError(400, `${campo} inválido`);
  return iso;
}

const valorBr = (s) => {
  const v = Number(String(s ?? '').trim().replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};

/** Contraparte do lançamento do Inter (quem recebeu/enviou). */
export function contraparte(desc) {
  let m = desc.match(/Cp :\d+-(.*?)"/);
  if (m) return m[1].trim();
  m = desc.match(/:\s*"(.*?)"/);
  const s = (m ? m[1] : desc).replace(/^\d{3} \d+ \d+ /, '').replace(/^00019 \d+ /, '');
  return s.trim();
}

/** Extrato CSV do Inter (`;`): Data Lançamento;Descrição;Valor;Saldo. */
export function lerCsvInter(texto) {
  const out = [];
  for (const linha of String(texto).split(/\r?\n/)) {
    const p = linha.split(';');
    if (p.length < 3 || !/^\d{2}\/\d{2}\/\d{4}$/.test(p[0].trim())) continue;
    const valor = valorBr(p[2]);
    if (valor == null) continue;
    out.push({ data: dataIso(p[0], 'data'), descricao: p[1].trim(), valor, saldo: p[3] ? valorBr(p[3]) : null });
  }
  return out;
}

/** Primeira regra (menor prioridade, depois id) que casa; null se nenhuma. */
function classificar(regras, t) {
  const alvo = t.descricao.toUpperCase();
  const sentido = t.valor >= 0 ? 'entrada' : 'saida';
  const r = regras.find((x) => (!x.sentido || x.sentido === sentido) && alvo.includes(x.padrao.toUpperCase()));
  return r ? Number(r.categoria_id) : null;
}

const carregarRegras = async (db = { query }) =>
  (await db.query(`SELECT padrao, sentido, categoria_id FROM ${S}.regra_categoria ORDER BY prioridade, id`)).rows;

/* --------------------------------------------------------------- importar */

async function importar(body) {
  const conta = String(body?.conta ?? '').trim();
  if (!conta) throw httpError(400, 'conta é obrigatória (ex.: número da conta no banco)');
  let lista;
  if (typeof body.csv === 'string') lista = lerCsvInter(body.csv);
  else if (Array.isArray(body.transacoes)) {
    lista = body.transacoes.map((t, i) => {
      const valor = Number(t?.valor);
      if (!t?.descricao || !Number.isFinite(valor)) throw httpError(400, `transacoes[${i}] precisa de descricao e valor`);
      return { data: dataIso(t.data, `transacoes[${i}].data`), descricao: String(t.descricao).trim(), valor, saldo: t.saldo ?? null };
    });
  } else throw httpError(400, 'envie `csv` (extrato Inter) ou `transacoes`');
  if (!lista.length) throw httpError(400, 'nenhuma transação encontrada');
  if (lista.length > 20000) throw httpError(400, 'máximo de 20000 transações por envio');

  // Linhas idênticas no mesmo dia (ex.: dois Pix iguais) são distintas: o hash inclui a ocorrência.
  const vistos = new Map();
  const linhas = lista.map((t) => {
    const base = `${conta}|${t.data}|${t.descricao}|${Number(t.valor).toFixed(2)}`;
    const k = (vistos.get(base) || 0) + 1;
    vistos.set(base, k);
    return { ...t, hash: createHash('sha1').update(`${base}|${k}`).digest('hex') };
  });

  const regras = await carregarRegras();
  const cats = linhas.map((t) => classificar(regras, t));
  const cliente = await (await getPool()).connect();
  try {
    await cliente.query('BEGIN');
    const { rows } = await cliente.query(
      `INSERT INTO ${S}.transacao_bancaria
         (conta, data, descricao, contraparte, valor, saldo, hash, categoria_id, categoria_origem)
       SELECT $1, d, ds, cp, v, s, h, c, CASE WHEN c IS NULL THEN NULL ELSE 'regra' END
       FROM unnest($2::date[], $3::text[], $4::text[], $5::numeric[], $6::numeric[], $7::text[], $8::bigint[])
            AS x(d, ds, cp, v, s, h, c)
       ON CONFLICT (hash) DO NOTHING RETURNING id, categoria_id`,
      [
        conta,
        linhas.map((t) => t.data),
        linhas.map((t) => t.descricao),
        linhas.map((t) => contraparte(t.descricao)),
        linhas.map((t) => t.valor),
        linhas.map((t) => t.saldo),
        linhas.map((t) => t.hash),
        cats,
      ],
    );
    await cliente.query('COMMIT');
    return {
      fonte: 'fornetech · transacoes',
      conta,
      recebidas: linhas.length,
      novas: rows.length,
      jaExistiam: linhas.length - rows.length,
      semCategoria: rows.filter((r) => r.categoria_id == null).length,
      periodo: { de: linhas.reduce((a, t) => (t.data < a ? t.data : a), linhas[0].data), ate: linhas.reduce((a, t) => (t.data > a ? t.data : a), linhas[0].data) },
    };
  } catch (e) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    cliente.release();
  }
}

async function recategorizar(body) {
  const todas = body?.todas === true; // false: só as sem categoria; true: refaz também as de regra (nunca as manuais)
  const regras = await carregarRegras();
  const { rows } = await query(
    `SELECT id, descricao, valor FROM ${S}.transacao_bancaria
     WHERE categoria_origem IS DISTINCT FROM 'manual' ${todas ? '' : 'AND categoria_id IS NULL'}`,
  );
  const ids = [];
  const cats = [];
  for (const r of rows) {
    const c = classificar(regras, { descricao: r.descricao, valor: Number(r.valor) });
    if (c != null) {
      ids.push(r.id);
      cats.push(c);
    }
  }
  if (ids.length) {
    await query(
      `UPDATE ${S}.transacao_bancaria t SET categoria_id=x.c, categoria_origem='regra'
       FROM unnest($1::bigint[], $2::bigint[]) AS x(i, c) WHERE t.id=x.i`,
      [ids, cats],
    );
  }
  return { fonte: 'fornetech · transacoes', analisadas: rows.length, categorizadas: ids.length };
}

/* ------------------------------------------------------------------ listar */

const SELECT_T = `
  SELECT t.id, t.conta, t.data, t.descricao, t.contraparte, t.valor, t.saldo, t.observacao,
         t.categoria_origem, c.id AS cat_id, c.nome AS cat_nome, c.grupo, c.custo, c.vinculavel_pedido,
         COALESCE((SELECT json_agg(json_build_object('pedidoId', p.pedido_id, 'valor', p.valor) ORDER BY p.pedido_id)
                   FROM ${S}.transacao_pedido p WHERE p.transacao_id=t.id), '[]'::json) AS pedidos
  FROM ${S}.transacao_bancaria t LEFT JOIN ${S}.categoria_transacao c ON c.id=t.categoria_id`;

function transacao(r) {
  const pedidos = (r.pedidos || []).map((p) => ({ pedidoId: Number(p.pedidoId), valor: n2(p.valor) }));
  const alocado = n2(pedidos.reduce((s, p) => s + p.valor, 0));
  return {
    id: Number(r.id),
    conta: r.conta,
    data: dia(r.data),
    descricao: r.descricao,
    contraparte: r.contraparte,
    valor: n2(r.valor),
    sentido: Number(r.valor) >= 0 ? 'entrada' : 'saida',
    saldo: n2(r.saldo),
    categoria: r.cat_id
      ? { id: Number(r.cat_id), nome: r.cat_nome, grupo: r.grupo, custo: r.custo, origem: r.categoria_origem }
      : null,
    observacao: r.observacao,
    pedidos,
    valorAlocado: alocado,
    semPedido: Boolean(r.vinculavel_pedido) && pedidos.length === 0,
  };
}

function filtros(q) {
  const w = ['true'];
  const p = [];
  const add = (sql, v) => {
    p.push(v);
    w.push(sql.replace('?', `$${p.length}`));
  };
  const de = q.data_inicial || q.from;
  const ate = q.data_final || q.to;
  if (de) add('t.data >= ?', dataIso(de, 'data_inicial'));
  if (ate) add('t.data <= ?', dataIso(ate, 'data_final'));
  if (q.conta) add('t.conta = ?', q.conta);
  if (q.categoria) add('c.id = ?', Number(q.categoria));
  if (q.grupo) add('c.grupo = ?', q.grupo);
  if (q.custo) add('c.custo = ?', q.custo);
  if (q.sentido === 'entrada') w.push('t.valor >= 0');
  if (q.sentido === 'saida') w.push('t.valor < 0');
  if (q.busca) add('t.descricao ILIKE ?', `%${q.busca.trim()}%`);
  if (q.sem_categoria === '1') w.push('t.categoria_id IS NULL');
  if (q.pedido) {
    if (!/^\d+$/.test(q.pedido)) throw httpError(400, 'pedido deve ser numérico');
    add(`EXISTS (SELECT 1 FROM ${S}.transacao_pedido x WHERE x.transacao_id=t.id AND x.pedido_id=?)`, Number(q.pedido));
  }
  if (q.sem_pedido === '1') {
    w.push(`c.vinculavel_pedido AND NOT EXISTS (SELECT 1 FROM ${S}.transacao_pedido x WHERE x.transacao_id=t.id)`);
  }
  return { cond: w.join(' AND '), params: p };
}

async function listar(q) {
  const { cond, params } = filtros(q);
  const limite = Math.min(Math.max(Math.floor(Number(q.limite)) || 100, 1), 500);
  const pagina = Math.max(Math.floor(Number(q.pagina)) || 1, 1);
  const from = `${S}.transacao_bancaria t LEFT JOIN ${S}.categoria_transacao c ON c.id=t.categoria_id`;
  const [{ rows: tot }, { rows }] = await Promise.all([
    query(
      `SELECT count(*)::int AS n, COALESCE(sum(t.valor) FILTER (WHERE t.valor>0),0) AS entradas,
              COALESCE(sum(t.valor) FILTER (WHERE t.valor<0),0) AS saidas FROM ${from} WHERE ${cond}`,
      params,
    ),
    query(`${SELECT_T} WHERE ${cond} ORDER BY t.data DESC, t.id DESC LIMIT ${limite} OFFSET ${(pagina - 1) * limite}`, params),
  ]);
  return {
    fonte: 'fornetech · transacoes',
    pagina,
    totalPaginas: Math.max(1, Math.ceil(tot[0].n / limite)),
    totalRegistros: tot[0].n,
    totalEntradas: n2(tot[0].entradas),
    totalSaidas: n2(tot[0].saidas),
    saldoPeriodo: n2(Number(tot[0].entradas) + Number(tot[0].saidas)),
    total: rows.length,
    transacoes: rows.map(transacao),
  };
}

async function obter(id) {
  const { rows } = await query(`${SELECT_T} WHERE t.id=$1`, [id]);
  if (!rows[0]) throw httpError(404, 'transação não encontrada');
  return rows[0];
}

/* ------------------------------------------------------------ editar/vincular */

async function editar(id, body) {
  const sets = [];
  const p = [id];
  await obter(id);
  if ('categoriaId' in body) {
    if (body.categoriaId === null) {
      sets.push('categoria_id=NULL', 'categoria_origem=NULL');
    } else {
      const { rows } = await query(`SELECT id FROM ${S}.categoria_transacao WHERE id=$1`, [Number(body.categoriaId)]);
      if (!rows[0]) throw httpError(400, 'categoriaId inexistente');
      p.push(Number(body.categoriaId));
      sets.push(`categoria_id=$${p.length}`, "categoria_origem='manual'");
    }
  }
  if ('observacao' in body) {
    p.push(body.observacao == null ? null : String(body.observacao).trim() || null);
    sets.push(`observacao=$${p.length}`);
  }
  if (!sets.length) throw httpError(400, 'nenhum campo para alterar (categoriaId, observacao)');
  await query(`UPDATE ${S}.transacao_bancaria SET ${sets.join(',')} WHERE id=$1`, p);
  if ('categoriaId' in body) {
    // Categoria que não liga a pedido não pode manter vínculo.
    await query(
      `DELETE FROM ${S}.transacao_pedido WHERE transacao_id=$1 AND NOT EXISTS (
         SELECT 1 FROM ${S}.transacao_bancaria t JOIN ${S}.categoria_transacao c ON c.id=t.categoria_id
         WHERE t.id=$1 AND c.vinculavel_pedido)`,
      [id],
    );
  }
  return { fonte: 'fornetech · transacoes', transacao: transacao(await obter(id)) };
}

async function vincular(id, body) {
  const t = transacao(await obter(id));
  if (!Array.isArray(body?.pedidos)) throw httpError(400, '`pedidos` deve ser uma lista (vazia remove os vínculos)');
  if (body.pedidos.length && !(await obter(id)).vinculavel_pedido) {
    throw httpError(409, 'a categoria desta transação não se liga a pedido; defina a categoria antes (Frete, Compra de produto…)');
  }
  const total = Math.abs(t.valor);
  const itens = body.pedidos.map((x, i) => {
    const pedidoId = Number(x?.pedidoId);
    if (!Number.isSafeInteger(pedidoId) || pedidoId <= 0) throw httpError(400, `pedidos[${i}].pedidoId inválido`);
    const valor = x.valor == null ? (body.pedidos.length === 1 ? total : null) : Number(x.valor);
    if (valor == null) throw httpError(400, `pedidos[${i}].valor é obrigatório quando há mais de um pedido`);
    if (!Number.isFinite(valor) || valor <= 0) throw httpError(400, `pedidos[${i}].valor inválido`);
    return { pedidoId, valor: Math.round(valor * 100) / 100 };
  });
  if (new Set(itens.map((x) => x.pedidoId)).size !== itens.length) throw httpError(400, 'pedido repetido');
  if (Math.round(itens.reduce((s, x) => s + x.valor, 0) * 100) > Math.round(total * 100)) {
    throw httpError(400, `a soma dos pedidos passa do valor da transação (${total})`);
  }
  if (itens.length) {
    const { rows } = await query(
      `SELECT id FROM portal_franqueado.pedido WHERE franquia_id=$1 AND id = ANY($2::bigint[])`,
      [lockedFranquiaId(), itens.map((x) => x.pedidoId)],
    );
    const achados = new Set(rows.map((r) => Number(r.id)));
    const faltam = itens.filter((x) => !achados.has(x.pedidoId)).map((x) => x.pedidoId);
    if (faltam.length) throw httpError(400, `pedido(s) fora da franquia ou não sincronizados: ${faltam.join(', ')}`);
  }
  const db = await (await getPool()).connect();
  try {
    await db.query('BEGIN');
    await db.query(`DELETE FROM ${S}.transacao_pedido WHERE transacao_id=$1`, [id]);
    for (const x of itens) {
      await db.query(`INSERT INTO ${S}.transacao_pedido (transacao_id, pedido_id, valor) VALUES ($1,$2,$3)`, [id, x.pedidoId, x.valor]);
    }
    await db.query('COMMIT');
  } catch (e) {
    await db.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    db.release();
  }
  return { fonte: 'fornetech · transacoes', transacao: transacao(await obter(id)) };
}

async function sugestoes(id) {
  const t = transacao(await obter(id));
  const total = Math.abs(t.valor);
  const f = lockedFranquiaId();
  const [porValor, porFatura, porNome] = await Promise.all([
    query(
      `SELECT id, cliente_nome, total, data FROM portal_franqueado.pedido
       WHERE franquia_id=$1 AND abs(total - $2) < 0.01 ORDER BY id DESC LIMIT 10`,
      [f, total],
    ),
    query(
      `SELECT DISTINCT p.id, p.cliente_nome, p.total, p.data FROM portal_franqueado.conta_receber c
       JOIN portal_franqueado.pedido p ON p.id=c.pedido_id
       WHERE c.franquia_id=$1 AND abs(c.valor - $2) < 0.01 ORDER BY p.id DESC LIMIT 10`,
      [f, total],
    ),
    t.contraparte && t.contraparte.length >= 4
      ? query(
          `SELECT id, cliente_nome, total, data FROM portal_franqueado.pedido
           WHERE franquia_id=$1 AND cliente_nome ILIKE $2 ORDER BY id DESC LIMIT 10`,
          [f, `%${t.contraparte.replace(/[%_]/g, '')}%`],
        )
      : { rows: [] },
  ]);
  const mapa = new Map();
  const add = (rows, motivo) => {
    for (const r of rows) {
      const x = mapa.get(Number(r.id)) || { pedidoId: Number(r.id), cliente: r.cliente_nome, total: n2(r.total), data: r.data, motivos: [] };
      x.motivos.push(motivo);
      mapa.set(x.pedidoId, x);
    }
  };
  add(porValor.rows, 'valor igual ao total do pedido');
  add(porFatura.rows, 'valor igual a uma fatura do pedido');
  add(porNome.rows, 'cliente parecido com a contraparte');
  return {
    fonte: 'fornetech · transacoes',
    transacaoId: id,
    sugestoes: [...mapa.values()].sort((a, b) => b.motivos.length - a.motivos.length),
  };
}

/* ------------------------------------------------------------ visão de pedido */

async function doPedido(pedidoId) {
  const { rows: ped } = await query(
    `SELECT id, cliente_nome, total, status FROM portal_franqueado.pedido WHERE franquia_id=$1 AND id=$2`,
    [lockedFranquiaId(), pedidoId],
  );
  if (!ped[0]) throw httpError(404, 'pedido não encontrado nesta franquia');
  const { rows } = await query(
    `${SELECT_T} WHERE EXISTS (SELECT 1 FROM ${S}.transacao_pedido x WHERE x.transacao_id=t.id AND x.pedido_id=$1)
     ORDER BY t.data, t.id`,
    [pedidoId],
  );
  const por = new Map();
  let recebido = 0;
  let custos = 0;
  const transacoes = rows.map((r) => {
    const t = transacao(r);
    const minha = t.pedidos.find((p) => p.pedidoId === pedidoId).valor; // parte desta transação neste pedido
    const nome = t.categoria?.nome ?? 'Sem categoria';
    if (t.sentido === 'entrada') recebido += minha;
    else {
      custos += minha;
      por.set(nome, (por.get(nome) || 0) + minha);
    }
    return { ...t, valorNoPedido: minha };
  });
  const total = n2(ped[0].total);
  return {
    fonte: 'fornetech · transacoes',
    pedido: { id: Number(ped[0].id), cliente: ped[0].cliente_nome, status: ped[0].status, total },
    recebido: n2(recebido),
    aReceber: total == null ? null : n2(Math.max(total - recebido, 0)),
    custos: n2(custos),
    custosPorCategoria: [...por].map(([categoria, valor]) => ({ categoria, valor: n2(valor) })).sort((a, b) => b.valor - a.valor),
    margemRealizada: n2(recebido - custos),
    margemSobreTotal: total ? n2(((recebido - custos) / total) * 100) : null,
    total: transacoes.length,
    transacoes,
  };
}

/* ------------------------------------------------------------ custos fixo/variável */

async function custos(q) {
  const { cond, params } = filtros(q);
  const base = `FROM ${S}.transacao_bancaria t JOIN ${S}.categoria_transacao c ON c.id=t.categoria_id
                WHERE c.no_resultado AND ${cond}`;
  const de = q.data_inicial || q.from;
  const ate = q.data_final || q.to;
  const bancoW = ['true'];
  const bancoP = [];
  if (de) {
    bancoP.push(dataIso(de, 'data_inicial'));
    bancoW.push(`t.data >= $${bancoP.length}`);
  }
  if (ate) {
    bancoP.push(dataIso(ate, 'data_final'));
    bancoW.push(`t.data <= $${bancoP.length}`);
  }
  const [porCat, porMes, semCat, banco] = await Promise.all([
    query(
      `SELECT c.id, c.nome, c.grupo, c.custo, count(*)::int AS lancamentos,
              COALESCE(sum(t.valor) FILTER (WHERE t.valor>0),0) AS entradas,
              COALESCE(-sum(t.valor) FILTER (WHERE t.valor<0),0) AS saidas
       ${base} GROUP BY c.id ORDER BY saidas DESC, entradas DESC`,
      params,
    ),
    query(
      `SELECT to_char(t.data,'YYYY-MM') AS mes,
              COALESCE(sum(t.valor) FILTER (WHERE c.grupo='receita'),0) AS receitas,
              COALESCE(-sum(t.valor) FILTER (WHERE c.custo='fixo' AND t.valor<0),0) AS fixos,
              COALESCE(-sum(t.valor) FILTER (WHERE c.custo='variavel' AND t.valor<0),0) AS variaveis
       ${base} GROUP BY 1 ORDER BY 1`,
      params,
    ),
    query(
      `SELECT count(*)::int AS n, COALESCE(sum(t.valor),0) AS valor FROM ${S}.transacao_bancaria t
       LEFT JOIN ${S}.categoria_transacao c ON c.id=t.categoria_id WHERE t.categoria_id IS NULL AND ${cond}`,
      params,
    ),
    query(
      `SELECT to_char(t.data,'YYYY-MM') AS mes,
              COALESCE(sum(t.valor) FILTER (WHERE t.valor>0),0) AS entradas,
              COALESCE(-sum(t.valor) FILTER (WHERE t.valor<0),0) AS saidas
       FROM ${S}.transacao_bancaria t WHERE ${bancoW.join(' AND ')} GROUP BY 1 ORDER BY 1`,
      bancoP,
    ),
  ]);
  const soma = (rows, campo) => n2(rows.reduce((s, r) => s + Number(r[campo]), 0));
  const receitas = soma(porMes.rows, 'receitas');
  const fixos = soma(porMes.rows, 'fixos');
  const variaveis = soma(porMes.rows, 'variaveis');
  return {
    fonte: 'fornetech · transacoes',
    receitas,
    custosFixos: fixos,
    custosVariaveis: variaveis,
    resultadoOperacional: n2(receitas - fixos - variaveis),
    semCategoria: { lancamentos: semCat.rows[0].n, valor: n2(semCat.rows[0].valor) },
    porCategoria: porCat.rows.map((r) => ({
      categoriaId: Number(r.id),
      categoria: r.nome,
      grupo: r.grupo,
      custo: r.custo,
      lancamentos: r.lancamentos,
      entradas: n2(r.entradas),
      saidas: n2(r.saidas),
    })),
    porMes: (() => {
      const map = new Map();
      for (const r of porMes.rows) {
        map.set(r.mes, {
          mes: r.mes,
          receitas: n2(r.receitas),
          custosFixos: n2(r.fixos),
          custosVariaveis: n2(r.variaveis),
          resultado: n2(Number(r.receitas) - Number(r.fixos) - Number(r.variaveis)),
          entradas: 0,
          saidas: 0,
        });
      }
      for (const r of banco.rows) {
        const cur = map.get(r.mes) || {
          mes: r.mes,
          receitas: 0,
          custosFixos: 0,
          custosVariaveis: 0,
          resultado: 0,
          entradas: 0,
          saidas: 0,
        };
        cur.entradas = n2(r.entradas);
        cur.saidas = n2(r.saidas);
        map.set(r.mes, cur);
      }
      return [...map.values()].sort((a, b) => a.mes.localeCompare(b.mes));
    })(),
  };
}

/* ----------------------------------------------------- categorias e regras */

const categoriaJson = (r) => ({
  id: Number(r.id),
  nome: r.nome,
  grupo: r.grupo,
  custo: r.custo,
  noResultado: r.no_resultado,
  vinculavelPedido: r.vinculavel_pedido,
});

const GRUPOS = ['receita', 'custo_pedido', 'operacional', 'financeiro', 'transferencia', 'ajuste', 'outros'];

function camposCategoria(b, parcial) {
  if (!b || typeof b !== 'object') throw httpError(400, 'corpo deve ser um objeto JSON');
  const o = {};
  if (!parcial || 'nome' in b) {
    if (!String(b.nome ?? '').trim()) throw httpError(400, 'nome é obrigatório');
    o.nome = String(b.nome).trim();
  }
  if (!parcial || 'grupo' in b) {
    if (!GRUPOS.includes(b.grupo)) throw httpError(400, `grupo deve ser um de: ${GRUPOS.join(', ')}`);
    o.grupo = b.grupo;
  }
  if ('custo' in b) {
    if (b.custo !== null && !['fixo', 'variavel'].includes(b.custo)) throw httpError(400, "custo deve ser 'fixo', 'variavel' ou null");
    o.custo = b.custo;
  }
  for (const [k, col] of [['noResultado', 'no_resultado'], ['vinculavelPedido', 'vinculavel_pedido']]) {
    if (k in b) {
      if (typeof b[k] !== 'boolean') throw httpError(400, `${k} deve ser boolean`);
      o[col] = b[k];
    }
  }
  return o;
}

const dup = (e) => (e?.code === '23505' ? httpError(409, 'já existe uma categoria com esse nome') : e);

async function categorias(method, id, body) {
  if (method === 'GET') {
    const { rows } = await query(`SELECT * FROM ${S}.categoria_transacao ORDER BY grupo, nome`);
    return { fonte: 'fornetech · transacoes', total: rows.length, categorias: rows.map(categoriaJson) };
  }
  try {
    if (method === 'POST' && !id) {
      const c = camposCategoria(body, false);
      const k = Object.keys(c);
      const { rows } = await query(
        `INSERT INTO ${S}.categoria_transacao (${k.join(',')}) VALUES (${k.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`,
        k.map((x) => c[x]),
      );
      return { categoria: categoriaJson(rows[0]) };
    }
    if (method === 'PATCH' && id) {
      const c = camposCategoria(body, true);
      const k = Object.keys(c);
      if (!k.length) throw httpError(400, 'nenhum campo para alterar');
      const { rows } = await query(
        `UPDATE ${S}.categoria_transacao SET ${k.map((x, i) => `${x}=$${i + 2}`).join(',')} WHERE id=$1 RETURNING *`,
        [id, ...k.map((x) => c[x])],
      );
      if (!rows[0]) throw httpError(404, 'categoria não encontrada');
      return { categoria: categoriaJson(rows[0]) };
    }
  } catch (e) {
    throw dup(e);
  }
  throw httpError(405, 'method not allowed');
}

async function regras(method, id, body) {
  if (method === 'GET') {
    const { rows } = await query(
      `SELECT r.id, r.padrao, r.sentido, r.prioridade, c.id AS cat_id, c.nome FROM ${S}.regra_categoria r
       JOIN ${S}.categoria_transacao c ON c.id=r.categoria_id ORDER BY r.prioridade, r.id`,
    );
    return {
      fonte: 'fornetech · transacoes',
      total: rows.length,
      regras: rows.map((r) => ({ id: Number(r.id), padrao: r.padrao, sentido: r.sentido, prioridade: r.prioridade, categoriaId: Number(r.cat_id), categoria: r.nome })),
    };
  }
  if (method === 'POST' && !id) {
    const padrao = String(body?.padrao ?? '').trim().toUpperCase();
    if (padrao.length < 3) throw httpError(400, 'padrao precisa de 3 caracteres ou mais');
    if (body.sentido != null && !['entrada', 'saida'].includes(body.sentido)) throw httpError(400, "sentido deve ser 'entrada', 'saida' ou ausente");
    const prio = body.prioridade == null ? 50 : Math.floor(Number(body.prioridade));
    if (!Number.isFinite(prio)) throw httpError(400, 'prioridade inválida');
    const { rows: c } = await query(`SELECT id FROM ${S}.categoria_transacao WHERE id=$1`, [Number(body.categoriaId)]);
    if (!c[0]) throw httpError(400, 'categoriaId inexistente');
    try {
      const { rows } = await query(
        `INSERT INTO ${S}.regra_categoria (padrao, sentido, categoria_id, prioridade) VALUES ($1,$2,$3,$4) RETURNING id`,
        [padrao, body.sentido ?? null, Number(body.categoriaId), prio],
      );
      return { id: Number(rows[0].id), dica: 'POST /transacoes/recategorizar aplica a regra às já importadas' };
    } catch (e) {
      throw e?.code === '23505' ? httpError(409, 'regra já existe') : e;
    }
  }
  if (method === 'DELETE' && id) {
    const r = await query(`DELETE FROM ${S}.regra_categoria WHERE id=$1`, [id]);
    if (!r.rowCount) throw httpError(404, 'regra não encontrada');
    return { ok: true };
  }
  throw httpError(405, 'method not allowed');
}

/* -------------------------------------------------------------- despacho */

export const TRANSACOES_ROTAS = [
  'POST /transacoes/importar',
  'GET /transacoes',
  'GET /transacoes/:id',
  'PATCH /transacoes/:id',
  'PUT /transacoes/:id/pedidos',
  'GET /transacoes/:id/sugestoes',
  'GET /transacoes/pedidos/:id',
  'GET /transacoes/custos',
  'GET /transacoes/categorias',
  'POST /transacoes/categorias',
  'PATCH /transacoes/categorias/:id',
  'GET /transacoes/regras',
  'POST /transacoes/regras',
  'DELETE /transacoes/regras/:id',
  'POST /transacoes/recategorizar',
];

export const ehRotaTransacoes = (path) => path === '/transacoes' || path.startsWith('/transacoes/');

/** @returns {Promise<object|null>} null = rota inexistente */
export async function handleTransacoes(method, path, q, lerCorpo) {
  await garantirSchema();
  const seg = path.split('/').filter(Boolean).slice(1);
  const num = (s) => (/^\d+$/.test(s ?? '') ? Number(s) : null);
  const [a, b, c] = seg;

  if (!a) {
    if (method === 'GET') return listar(q);
    throw httpError(405, 'method not allowed');
  }
  if (a === 'importar' && !b) {
    if (method === 'POST') return importar(await lerCorpo());
    throw httpError(405, 'method not allowed');
  }
  if (a === 'recategorizar' && !b) {
    if (method === 'POST') return recategorizar(await lerCorpo().catch(() => ({})));
    throw httpError(405, 'method not allowed');
  }
  if (a === 'custos' && !b) {
    if (method === 'GET') return custos(q);
    throw httpError(405, 'method not allowed');
  }
  if (a === 'categorias' && seg.length <= 2 && (b === undefined || num(b))) {
    return categorias(method, num(b), method === 'GET' ? null : await lerCorpo());
  }
  if (a === 'regras' && seg.length <= 2 && (b === undefined || num(b))) {
    return regras(method, num(b), ['POST'].includes(method) ? await lerCorpo() : null);
  }
  if (a === 'pedidos' && num(b) && !c) {
    if (method === 'GET') return doPedido(num(b));
    throw httpError(405, 'method not allowed');
  }
  const id = num(a);
  if (id && !b) {
    if (method === 'GET') return { fonte: 'fornetech · transacoes', transacao: transacao(await obter(id)) };
    if (method === 'PATCH') return editar(id, await lerCorpo());
    throw httpError(405, 'method not allowed');
  }
  if (id && b === 'pedidos' && !c) {
    if (method === 'PUT') return vincular(id, await lerCorpo());
    throw httpError(405, 'method not allowed');
  }
  if (id && b === 'sugestoes' && !c) {
    if (method === 'GET') return sugestoes(id);
    throw httpError(405, 'method not allowed');
  }
  return null;
}
