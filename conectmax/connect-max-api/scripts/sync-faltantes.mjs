#!/usr/bin/env node
/**
 * Completa o Postgres com o que falta do portal (Campinas, franquia 9) para o GET /db/* responder
 * com os mesmos contratos dos GETs do portal. Só busca o que ainda não está no banco.
 *
 * Pré-requisito: tabelas normalizadas já sincronizadas (orcamento, pedido, nota_fiscal,
 * conta_receber, faturamento_linha, chamado, notificacao):
 *   node ../portal-api/scripts/sync-campinas-postgres.mjs --franquia=9 --delta
 *
 * Uso (DB_* iguais aos do deploy; com túnel SSH: DB_HOST=127.0.0.1 DB_PORT=5433):
 *   DB_HOST=… DB_PASSWORD=… node scripts/sync-faltantes.mjs --dry-run      # só conta o que falta
 *   DB_HOST=… DB_PASSWORD=… node scripts/sync-faltantes.mjs                # sincroniza tudo que falta
 *   … --only=pedido_detalhe,nota_detalhe --limit=20 --concurrency=1
 *   … --refresh-listas   # também atualiza itens de listas já gravados (ex.: status da logística)
 *
 * Passos (--only): fluxo, listas, pedido_detalhe, orcamento, cliente, nota_detalhe,
 *                  nota_xml, fatura_detalhe, transportadora_detalhe, logistica_detalhe
 *
 * XML da NF: grava em portal_franqueado.nota_fiscal_xml. Sem XML no portal (404) grava xml vazio
 * e só tenta de novo se a linha da nota for ressincronizada. Antes: o sync não baixava XML.
 * Rollback do XML: DELETE FROM portal_franqueado.nota_fiscal_xml;
 *
 * 404 do portal (id fora da lista da franquia) grava `{ausente:true}` e não volta a buscar.
 * Progresso: /var/lib/connect-max-api/sync-progress.json (ou SYNC_PROGRESS_PATH).
 * Ritmo: 1 pedido por vez, ≥1,5 s entre chamadas (`PORTAL_MIN_INTERVAL_MS`).
 * Listagem de orçamento/cliente/fatura/transportadora uma vez; id fora da lista vira ausente sem abrir o detalhe.
 * Cada linha do log leva o horário de Brasília (`HH:MM:SS`).
 * Antes: concurrency 2–4, sem pausa, cada 404 podia varrer a listagem, e o log não tinha hora.
 * Rollback: git checkout scripts/sync-faltantes.mjs src/portal.js; apagar o JSON de progresso.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

for (const s of [process.stdout, process.stderr]) {
  if (s._handle && typeof s._handle.setBlocking === 'function') s._handle.setBlocking(true);
}

function horario() {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
}
const log0 = console.log.bind(console);
const err0 = console.error.bind(console);
console.log = (...a) => log0(horario(), ...a);
console.error = (...a) => err0(horario(), ...a);

// Sem teto de 50: aqui queremos tudo. Precisa vir antes de importar os módulos da API.
process.env.EXTRACT_LIMIT = process.env.EXTRACT_LIMIT || '1000000';
process.env.PORTAL_MIN_INTERVAL_MS = process.env.PORTAL_MIN_INTERVAL_MS || '1500';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { getPool } = await import('../src/db.js');
const { LOCKED_FRANQUIA_ID: FID } = await import('../src/franquia.js');
const { fetchAjax, fetchPageHtml } = await import('../src/portal.js');
const { handlePortalGet, camposDoFormulario, aquecerListagem } = await import('../src/portal-gets.js');
const { parsePedidoDetalheHtml } = await import('../src/parse-pedido-detalhe.js');
const { parsePedidoItensHtml } = await import('../src/parse-pedido-itens.js');
const { parseFluxoPrevistoHtml } = await import('../src/parse-fluxo.js');
const { dataValueRows, maxCurrentPage } = await import('../src/html-utils.js');

const T = 'portal_franqueado';
const arg = (nome, def) => {
  const hit = process.argv.find((a) => a.startsWith(`--${nome}=`));
  return hit ? hit.slice(nome.length + 3) : def;
};
const flag = (nome) => process.argv.includes(`--${nome}`);

const DRY = flag('dry-run');
const REFRESH_LISTAS = flag('refresh-listas');
const LIMIT = Number(arg('limit', 0)) || Infinity;
const CONC = Math.max(1, Number(arg('concurrency', 1)) || 1);
const PAUSA_MS = Math.max(0, Number(process.env.PORTAL_MIN_INTERVAL_MS || 1500) || 0);
const PROGRESS_PATH = process.env.SYNC_PROGRESS_PATH || '/var/lib/connect-max-api/sync-progress.json';
const MAX_PAGINAS = Number(arg('max-paginas', 3000)) || 3000;
const ONLY = arg('only', '') ? new Set(arg('only').split(',')) : null;
const quer = (passo) => !ONLY || ONLY.has(passo);

const PERIODO_TODO = { data_inicial: '01/01/2020', data_final: '31/12/2035' };
const pool = await getPool();
const q = (sql, params) => pool.query(sql, params);
const falhas = [];
let passoAtual = '';

function ehAusente(err) {
  if (err?.status === 404) return true;
  return /não encontrad[oa]|nao encontrad[oa]/i.test(String(err?.message || err));
}

async function gravarProgresso(extra = {}) {
  const body = {
    passo: passoAtual,
    concurrency: CONC,
    atualizadoEm: new Date().toISOString(),
    ...extra,
  };
  try {
    await mkdir(dirname(PROGRESS_PATH), { recursive: true });
    await writeFile(PROGRESS_PATH, JSON.stringify(body, null, 2));
  } catch (err) {
    console.error(`progresso: ${err?.message || err}`);
  }
}

async function pool_(itens, fn, tipo) {
  let i = 0;
  let feitos = 0;
  let ausentes = 0;
  await gravarProgresso({ tipo, feitos: 0, total: itens.length, ausentes: 0 });
  const worker = async () => {
    while (i < itens.length) {
      const item = itens[i++];
      try {
        await fn(item);
      } catch (err) {
        if (tipo && ehAusente(err)) {
          ausentes++;
          if (tipo === 'nota_xml') await guardarXml(item, '');
          else await guardar(tipo, item, { ausente: true, motivo: String(err?.message || err) });
          console.error(`  ~ ${item}: ausente`);
        } else {
          falhas.push(`${item}: ${err?.message || err}`);
          console.error(`  ! ${item}: ${err?.message || err}`);
        }
      }
      if (++feitos % 25 === 0) {
        console.log(`  … ${feitos}/${itens.length}`);
        await gravarProgresso({ tipo, feitos, total: itens.length, ausentes });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONC, itens.length || 1) }, worker));
  await gravarProgresso({ tipo, feitos, total: itens.length, ausentes, fim: true });
}

async function chavesGravadas(tipo) {
  const { rows } = await q(`SELECT chave FROM ${T}.recurso WHERE franquia_id=$1 AND tipo=$2`, [FID, tipo]);
  return new Set(rows.map((r) => r.chave));
}

async function guardar(tipo, chave, payload, { pagina = null, ord = null, atualizar = false } = {}) {
  await q(
    `INSERT INTO ${T}.recurso (franquia_id, tipo, chave, pagina, ord, payload)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (franquia_id, tipo, chave) DO ${
       atualizar
         ? 'UPDATE SET payload=EXCLUDED.payload, pagina=EXCLUDED.pagina, ord=EXCLUDED.ord, synced_at=now()'
         : 'NOTHING'
     }`,
    [FID, tipo, String(chave), pagina, ord, JSON.stringify(payload)],
  );
}

/** ids do banco (coluna) que ainda não têm recurso do tipo. */
async function faltando(tipo, sql) {
  const { rows } = await q(sql, [FID]);
  const tem = await chavesGravadas(tipo);
  const ids = rows.map((r) => String(r.id)).filter((id) => !tem.has(id));
  console.log(`${tipo}: ${rows.length} no funil · ${tem.size} gravados · faltam ${ids.length}`);
  return ids.slice(0, LIMIT);
}

/** Uma passagem pela listagem; ids fora dela não abrem tela de detalhe. */
async function idsDaListagem(page, extra = {}) {
  const ids = new Set();
  let total = 1;
  for (let p = 1; p <= total && p <= MAX_PAGINAS; p++) {
    const { html } = await fetchPageHtml(page, { ...extra, current_page: p });
    for (const r of dataValueRows(html)) ids.add(String(r.id));
    total = maxCurrentPage(html) || 1;
    if (p === 1 || p % 20 === 0) console.log(`  lista ${page}: página ${p}/${total} · ${ids.size} ids`);
  }
  return ids;
}

async function separarNaLista(tipo, ids, page, extra) {
  if (!ids.length) return [];
  const naLista = await idsDaListagem(page, extra);
  aquecerListagem(page, naLista);
  const buscar = [];
  let fora = 0;
  for (const id of ids) {
    if (naLista.has(String(id))) buscar.push(id);
    else {
      fora++;
      if (!DRY) await guardar(tipo, id, { ausente: true, motivo: 'fora da listagem da franquia' });
    }
  }
  console.log(`${tipo}: ${buscar.length} na lista · ${fora} fora (sem detalhe)`);
  return buscar;
}

/* -------------------------------------------------------------------- passos */

async function passoFluxo() {
  const hoje = new Date();
  const meses = ['atual'];
  for (let a = 2025, m = 1; a < hoje.getFullYear() + 1 || (a === hoje.getFullYear() + 1 && m <= 6); ) {
    meses.push(`${a}-${String(m).padStart(2, '0')}`);
    if (++m > 12) {
      m = 1;
      a++;
    }
  }
  const tem = await chavesGravadas('fluxo');
  const falta = meses.filter((m) => !tem.has(m)).slice(0, LIMIT);
  console.log(`fluxo: ${meses.length} meses · faltam ${falta.length}`);
  if (DRY) return;
  await pool_(falta, async (mes) => {
    const { html } = await fetchPageHtml('fluxo_previsto', mes === 'atual' ? {} : { data: mes });
    await guardar('fluxo', mes, parseFluxoPrevistoHtml(html));
  }, 'fluxo');
}

async function listaPaginada(tipo, rota, extra, chaveDe, itensDe) {
  let totalPaginas = 1;
  let gravados = 0;
  const tem = await chavesGravadas(tipo);
  for (let p = 1; p <= totalPaginas && p <= MAX_PAGINAS; p++) {
    const out = await handlePortalGet(rota, { ...extra, pagina: String(p) });
    totalPaginas = out.totalPaginas || 1;
    const itens = itensDe(out);
    if (p === 1 && out.totalRegistros && tem.size >= out.totalRegistros && !REFRESH_LISTAS) {
      console.log(`${tipo}: já completo (${tem.size}/${out.totalRegistros})`);
      return;
    }
    if (!itens.length) break;
    if (DRY) {
      console.log(`${tipo}: ${out.totalRegistros ?? '?'} no portal · ${tem.size} gravados`);
      return;
    }
    for (const [i, it] of itens.entries()) {
      await guardar(tipo, chaveDe(it), it, { pagina: p, ord: i, atualizar: REFRESH_LISTAS });
      gravados++;
    }
    if (p % 20 === 0) console.log(`  ${tipo}: página ${p}/${totalPaginas}`);
  }
  console.log(`${tipo}: ${gravados} itens gravados`);
}

async function passoListas() {
  await listaPaginada('cliente', '/clientes', {}, (c) => c.id, (o) => o.clientes);
  await listaPaginada('boleto', '/boletos', { ...PERIODO_TODO }, (b) => b.id, (o) => o.boletos);
  await listaPaginada('produto', '/produtos', {}, (p) => p.id, (o) => o.produtos);
  await listaPaginada('logistica', '/logistica', { ...PERIODO_TODO }, (l) => l.pedido, (o) => o.pedidos);

  const transp = await handlePortalGet('/transportadoras', {});
  const vend = await handlePortalGet('/faturamento/vendedores', {});
  console.log(`transportadora: ${transp.total} no portal · faturamento_vendedor: ${vend.total}`);
  if (DRY) return;
  for (const [i, t] of transp.transportadoras.entries()) {
    await guardar('transportadora', t.id, t, { pagina: 1, ord: i, atualizar: REFRESH_LISTAS });
  }
  for (const [i, v] of vend.vendedores.entries()) {
    await guardar('faturamento_vendedor', v.id, v, { pagina: 1, ord: i, atualizar: REFRESH_LISTAS });
  }
}

async function detalhePedido(id) {
  const { html } = await fetchPageHtml('pedidos_edicao', { id_pedido: id, action: 'visualizar' });
  const detalhe = parsePedidoDetalheHtml(html, Number(id));
  detalhe.campos = camposDoFormulario(html);
  const { body } = await fetchAjax('/franqueado/ajax/pedidos/produtos.php', { id_pedido: id }, { method: 'POST' });
  detalhe.itens = parsePedidoItensHtml(body);
  detalhe.itensTotal = detalhe.itens.length;
  return detalhe;
}

async function passoPedidoDetalhe() {
  const ids = await faltando('pedido_detalhe', `SELECT id FROM ${T}.pedido WHERE franquia_id=$1 ORDER BY id DESC`);
  if (DRY) return;
  await pool_(ids, async (id) => guardar('pedido_detalhe', id, await detalhePedido(id)), 'pedido_detalhe');
}

async function passoOrcamento() {
  const ids = await faltando('orcamento_detalhe', `SELECT id FROM ${T}.orcamento WHERE franquia_id=$1 ORDER BY id DESC`);
  const idsH = await faltando('orcamento_historico', `SELECT id FROM ${T}.orcamento WHERE franquia_id=$1 ORDER BY id DESC`);
  if (DRY) {
    if (ids.length || idsH.length) await idsDaListagem('orcamentos', PERIODO_TODO);
    return;
  }
  const naLista = ids.length || idsH.length ? await idsDaListagem('orcamentos', PERIODO_TODO) : new Set();
  if (naLista.size) aquecerListagem('orcamentos', naLista);
  const buscar = [];
  for (const id of ids) {
    if (naLista.has(String(id))) buscar.push(id);
    else await guardar('orcamento_detalhe', id, { ausente: true, motivo: 'fora da listagem da franquia' });
  }
  console.log(`orcamento_detalhe: ${buscar.length} na lista · ${ids.length - buscar.length} fora (sem detalhe)`);
  await pool_(buscar, async (id) => {
    const o = await handlePortalGet(`/orcamentos/${id}`, {});
    await guardar('orcamento_detalhe', id, o.orcamento);
  }, 'orcamento_detalhe');
  const buscarH = [];
  for (const id of idsH) {
    if (naLista.has(String(id))) buscarH.push(id);
    else await guardar('orcamento_historico', id, { ausente: true, motivo: 'fora da listagem da franquia' });
  }
  console.log(`orcamento_historico: ${buscarH.length} na lista · ${idsH.length - buscarH.length} fora (sem detalhe)`);
  await pool_(buscarH, async (id) => {
    const o = await handlePortalGet(`/orcamentos/${id}/historico`, {});
    await guardar('orcamento_historico', id, o.historico);
  }, 'orcamento_historico');
}

async function passoCliente() {
  const sql = `SELECT chave AS id FROM ${T}.recurso WHERE franquia_id=$1 AND tipo='cliente'`;
  const ids = await faltando('cliente_detalhe', sql);
  const idsH = await faltando('cliente_historico', sql);
  if (DRY) return;
  const buscar = await separarNaLista('cliente_detalhe', ids, 'clientes');
  await pool_(buscar, async (id) => {
    const o = await handlePortalGet(`/clientes/${id}`, {});
    await guardar('cliente_detalhe', id, o.cliente);
  }, 'cliente_detalhe');
  const buscarH = idsH.filter((id) => buscar.includes(id) || !ids.includes(id));
  for (const id of idsH.filter((id) => !buscarH.includes(id))) {
    await guardar('cliente_historico', id, { ausente: true, motivo: 'fora da listagem da franquia' });
  }
  await pool_(buscarH, async (id) => {
    const o = await handlePortalGet(`/clientes/${id}/historico`, {});
    await guardar('cliente_historico', id, o.tabelas);
  }, 'cliente_historico');
}

async function passoNota() {
  const ids = await faltando('nota_detalhe', `SELECT id FROM ${T}.nota_fiscal WHERE franquia_id=$1 ORDER BY id DESC`);
  if (DRY) return;
  await pool_(ids, async (id) => {
    const o = await handlePortalGet(`/notas-fiscais/${id}`, {});
    await guardar('nota_detalhe', id, o.nota);
  }, 'nota_detalhe');
}

async function guardarXml(notaId, xml) {
  await q(
    `INSERT INTO ${T}.nota_fiscal_xml (nota_id, xml)
     VALUES ($1, $2)
     ON CONFLICT (nota_id) DO UPDATE SET xml=EXCLUDED.xml, synced_at=now()`,
    [notaId, xml],
  );
}

async function passoNotaXml() {
  await q(`CREATE TABLE IF NOT EXISTS ${T}.nota_fiscal_xml (
    nota_id BIGINT PRIMARY KEY REFERENCES ${T}.nota_fiscal(id) ON DELETE CASCADE,
    xml TEXT,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  const { rows: alvoRows } = await q(
    `SELECT count(*)::int AS n FROM ${T}.nota_fiscal WHERE franquia_id=$1`,
    [FID],
  );
  const { rows: gravRows } = await q(
    `SELECT count(*)::int AS n FROM ${T}.nota_fiscal_xml x
     JOIN ${T}.nota_fiscal n ON n.id=x.nota_id
     WHERE n.franquia_id=$1 AND COALESCE(x.xml,'') <> ''`,
    [FID],
  );
  const { rows } = await q(
    `SELECT n.id
     FROM ${T}.nota_fiscal n
     LEFT JOIN ${T}.nota_fiscal_xml x ON x.nota_id = n.id
     WHERE n.franquia_id=$1
       AND (x.nota_id IS NULL OR (COALESCE(x.xml,'') = '' AND n.synced_at > x.synced_at))
     ORDER BY n.id DESC`,
    [FID],
  );
  const ids = rows.map((r) => String(r.id)).slice(0, LIMIT);
  console.log(`nota_xml: ${alvoRows[0].n} notas · ${gravRows[0].n} xml · faltam ${ids.length}`);
  if (DRY) return;
  await pool_(ids, async (id) => {
    try {
      const o = await handlePortalGet(`/notas-fiscais/${id}/xml`, {});
      const xml = xmlDoRaw(o?.raw);
      if (!/^\s*</.test(xml)) {
        throw Object.assign(new Error('nota sem XML disponível no portal'), { status: 404 });
      }
      await guardarXml(id, xml);
    } catch (err) {
      if (ehAusente(err) || /sem XML/i.test(String(err?.message || err))) {
        await guardarXml(id, '');
        console.error(`  ~ ${id}: sem XML`);
        return;
      }
      throw err;
    }
  }, 'nota_xml');
}

function xmlDoRaw(raw) {
  if (!Buffer.isBuffer(raw)) return String(raw || '');
  const head = raw.subarray(0, 80).toString('latin1');
  const enc = /encoding=["']([^"']+)["']/i.exec(head)?.[1] || 'utf-8';
  return raw.toString(/8859-1|latin-?1/i.test(enc) ? 'latin1' : 'utf8');
}

async function passoFatura() {
  const ids = await faltando('fatura_detalhe', `SELECT id FROM ${T}.conta_receber WHERE franquia_id=$1 ORDER BY id DESC`);
  if (DRY) return;
  const buscar = await separarNaLista('fatura_detalhe', ids, 'contasareceber', PERIODO_TODO);
  await pool_(buscar, async (id) => {
    const o = await handlePortalGet(`/faturas/${id}`, {});
    await guardar('fatura_detalhe', id, o.fatura);
  }, 'fatura_detalhe');
}

async function passoTransportadoraDetalhe() {
  const ids = await faltando(
    'transportadora_detalhe',
    `SELECT chave AS id FROM ${T}.recurso WHERE franquia_id=$1 AND tipo='transportadora'`,
  );
  if (DRY) return;
  const buscar = await separarNaLista('transportadora_detalhe', ids, 'transportadoras');
  await pool_(buscar, async (id) => {
    const o = await handlePortalGet(`/transportadoras/${id}`, {});
    await guardar('transportadora_detalhe', id, o.transportadora);
  }, 'transportadora_detalhe');
}

async function passoLogisticaDetalhe() {
  const ids = await faltando('logistica_detalhe', `SELECT id FROM ${T}.pedido WHERE franquia_id=$1 ORDER BY id DESC`);
  if (DRY) return;
  await pool_(ids, async (id) => {
    await guardar('logistica_detalhe', id, await handlePortalGet(`/logistica/${id}`, {}));
  }, 'logistica_detalhe');
}

/* ---------------------------------------------------------------------- main */

console.log(`franquia ${FID} · dry-run=${DRY} · concurrency=${CONC} · pausa=${PAUSA_MS}ms · limit=${LIMIT}`);
await q(await readFile(join(ROOT, 'sql/schema-recurso.sql'), 'utf8'));

const PASSOS = [
  ['fluxo', passoFluxo],
  ['listas', passoListas],
  ['pedido_detalhe', passoPedidoDetalhe],
  ['orcamento', passoOrcamento],
  ['cliente', passoCliente],
  ['nota_detalhe', passoNota],
  ['nota_xml', passoNotaXml],
  ['fatura_detalhe', passoFatura],
  ['transportadora_detalhe', passoTransportadoraDetalhe],
  ['logistica_detalhe', passoLogisticaDetalhe],
];
for (const [nome, fn] of PASSOS) {
  if (!quer(nome)) continue;
  passoAtual = nome;
  console.log(`== ${nome}`);
  await gravarProgresso({ tipo: nome });
  try {
    await fn();
  } catch (err) {
    falhas.push(`${nome}: ${err?.message || err}`);
    console.error(`passo ${nome} falhou: ${err?.message || err}`);
  }
}
await gravarProgresso({ tipo: passoAtual, fim: true, falhas: falhas.length });

const { rows } = await q(
  `SELECT tipo, count(*)::int AS n FROM ${T}.recurso WHERE franquia_id=$1 GROUP BY tipo ORDER BY tipo`,
  [FID],
);
console.log('recurso no banco:', Object.fromEntries(rows.map((r) => [r.tipo, r.n])));
if (falhas.length) {
  console.error(`${falhas.length} falhas (rode de novo: só o que faltou será buscado)`);
  process.exitCode = 1;
}
await pool.end();
