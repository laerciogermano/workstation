/**
 * Capital da empresa (Trello #26): balanço mensal com o que a empresa tem (ativos) e o que deve (passivos),
 * para saber quanto de capital dá para resgatar se a operação parar.
 *
 *   GET    /capital                    meses com totais (série)
 *   GET    /capital/:mes               itens do mês (aaaa-mm) + totais
 *   POST   /capital                    { mes, lado: ativo|passivo, categoria, descricao, valor, recuperavel?, observacao? }
 *   PATCH  /capital/itens/:id          edita um item
 *   DELETE /capital/itens/:id
 *   POST   /capital/:mes/copiar        { de: aaaa-mm } copia os itens de outro mês (ponto de partida do mês novo)
 *
 * recuperavel = quanto se espera resgatar do ativo (padrão = valor). Em um ativo duvidoso (ex.: pagamento atrasado)
 * ponha menos. Capital contábil = ativos − passivos; capital resgatável = Σ recuperável − passivos.
 */
import { query } from './db.js';
import { S, httpError, schemaUmaVez, n2, texto, numero, mes as vMes, corpo, atualizar, inserir, apagar, num } from './fin-util.js';

export const garantirSchema = schemaUmaVez(`
CREATE SCHEMA IF NOT EXISTS ${S};
CREATE TABLE IF NOT EXISTS ${S}.capital_item (
  id BIGSERIAL PRIMARY KEY,
  mes TEXT NOT NULL CHECK (mes ~ '^\\d{4}-(0[1-9]|1[0-2])$'),
  lado TEXT NOT NULL CHECK (lado IN ('ativo','passivo')),
  categoria TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  valor NUMERIC(14,2) NOT NULL,
  recuperavel NUMERIC(14,2),
  observacao TEXT,
  ordem INT NOT NULL DEFAULT 0,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_capital_item ON ${S}.capital_item (mes, lado, categoria, descricao);
CREATE INDEX IF NOT EXISTS idx_capital_mes ON ${S}.capital_item (mes);
`);

const item = (r) => ({
  id: Number(r.id), mes: r.mes, lado: r.lado, categoria: r.categoria, descricao: r.descricao, valor: n2(r.valor),
  recuperavel: r.lado === 'ativo' ? n2(r.recuperavel ?? r.valor) : null, observacao: r.observacao, ordem: r.ordem,
});

function totais(itens) {
  const soma = (f) => n2(itens.filter(f).reduce((s, i) => s + i.valor, 0));
  const ativos = soma((i) => i.lado === 'ativo');
  const passivos = soma((i) => i.lado === 'passivo');
  const recup = n2(itens.filter((i) => i.lado === 'ativo').reduce((s, i) => s + i.recuperavel, 0));
  return { ativos, passivos, capital: n2(ativos - passivos), recuperavel: recup, capitalResgatavel: n2(recup - passivos) };
}

async function serie() {
  const { rows } = await query(`SELECT * FROM ${S}.capital_item ORDER BY mes, lado, ordem, id`);
  const por = new Map();
  for (const r of rows) (por.get(r.mes) ?? por.set(r.mes, []).get(r.mes)).push(item(r));
  return { fonte: 'fornetech · capital', meses: [...por].map(([m, l]) => ({ mes: m, ...totais(l) })) };
}

async function doMes(m) {
  vMes(m);
  const { rows } = await query(`SELECT * FROM ${S}.capital_item WHERE mes=$1 ORDER BY lado, ordem, id`, [m]);
  const itens = rows.map(item);
  return { fonte: 'fornetech · capital', mes: m, ...totais(itens), ativosItens: itens.filter((i) => i.lado === 'ativo'), passivosItens: itens.filter((i) => i.lado === 'passivo') };
}

function campos(b, criar) {
  corpo(b);
  const o = {};
  if (criar || 'mes' in b) o.mes = vMes(b.mes);
  if (criar || 'lado' in b) {
    if (!['ativo', 'passivo'].includes(b.lado)) throw httpError(400, 'lado deve ser ativo ou passivo');
    o.lado = b.lado;
  }
  if (criar || 'categoria' in b) {
    const c = texto(b.categoria);
    if (!c) throw httpError(400, 'categoria é obrigatória');
    o.categoria = c;
  }
  if ('descricao' in b) o.descricao = texto(b.descricao) ?? '';
  if (criar || 'valor' in b) o.valor = numero(b.valor, 'valor');
  if ('recuperavel' in b) o.recuperavel = numero(b.recuperavel, 'recuperavel', { nulo: true });
  if ('observacao' in b) o.observacao = texto(b.observacao);
  if ('ordem' in b) o.ordem = Math.floor(numero(b.ordem, 'ordem'));
  return o;
}

const dup = (e) => (e.code === '23505' ? httpError(409, 'já existe um item igual nesse mês (mesma categoria e descrição)') : e);

export const CAPITAL_ROTAS = [
  'GET /capital', 'GET /capital/:mes', 'POST /capital', 'PATCH /capital/itens/:id', 'DELETE /capital/itens/:id', 'POST /capital/:mes/copiar',
];
export const ehRotaCapital = (p) => p === '/capital' || p.startsWith('/capital/');

export async function handleCapital(method, path, q, lerCorpo) {
  await garantirSchema();
  const [a, b, c] = path.split('/').filter(Boolean).slice(1);
  try {
    if (!a) {
      if (method === 'GET') return serie();
      if (method === 'POST') return { item: item(await inserir('capital_item', campos(await lerCorpo(), true))) };
    } else if (a === 'itens' && num(b) && !c) {
      if (method === 'PATCH') return { item: item(await atualizar('capital_item', num(b), campos(await lerCorpo(), false))) };
      if (method === 'DELETE') return apagar('capital_item', num(b));
    } else if (/^\d{4}-\d{2}$/.test(a) && !b) {
      if (method === 'GET') return doMes(a);
    } else if (/^\d{4}-\d{2}$/.test(a) && b === 'copiar' && method === 'POST') {
      const de = vMes(corpo(await lerCorpo()).de, 'de');
      const { rowCount } = await query(
        `INSERT INTO ${S}.capital_item (mes,lado,categoria,descricao,valor,recuperavel,observacao,ordem)
         SELECT $1,lado,categoria,descricao,valor,recuperavel,observacao,ordem FROM ${S}.capital_item WHERE mes=$2
         ON CONFLICT DO NOTHING`, [a, de]);
      return { copiados: rowCount, ...(await doMes(a)) };
    } else return null;
  } catch (e) {
    throw dup(e);
  }
  throw httpError(405, 'method not allowed');
}
