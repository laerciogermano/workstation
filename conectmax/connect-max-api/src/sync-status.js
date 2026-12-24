/**
 * Progresso da extração portal → Postgres. Só lê o banco e o log local; não vai ao portal.
 *
 * GET /db/sync-status
 * Caminho inverso: apagar este arquivo, a rota em index.js e sync.html.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { query } from './db.js';
import { lockedFranquiaId } from './franquia.js';

const T = 'portal_franqueado';
const LOG_DIR = process.env.SYNC_LOG_DIR || '/var/log/connect-max-api';
const PROGRESS_PATH = process.env.SYNC_PROGRESS_PATH || '/var/lib/connect-max-api/sync-progress.json';

async function count(sql, params) {
  const { rows } = await query(sql, params);
  return Number(rows[0]?.n || 0);
}

async function countXml(sql, params) {
  try {
    return await count(sql, params);
  } catch (err) {
    if (err?.code === '42P01') return 0;
    throw err;
  }
}

async function recursoCount(fid, tipo) {
  return count(`SELECT count(*)::int AS n FROM ${T}.recurso WHERE franquia_id=$1 AND tipo=$2`, [fid, tipo]);
}

async function recursoAusente(fid, tipo) {
  return count(
    `SELECT count(*)::int AS n FROM ${T}.recurso
     WHERE franquia_id=$1 AND tipo=$2 AND payload->>'ausente' = 'true'`,
    [fid, tipo],
  );
}

async function ultimoRecurso(fid, tipo) {
  const { rows } = await query(
    `SELECT max(synced_at) AS t FROM ${T}.recurso WHERE franquia_id=$1 AND tipo=$2`,
    [fid, tipo],
  );
  return rows[0]?.t ? new Date(rows[0].t).toISOString() : null;
}

async function ultimoXml(fid) {
  try {
    const { rows } = await query(
      `SELECT max(x.synced_at) AS t FROM ${T}.nota_fiscal_xml x
       JOIN ${T}.nota_fiscal n ON n.id=x.nota_id
       WHERE n.franquia_id=$1`,
      [fid],
    );
    return rows[0]?.t ? new Date(rows[0].t).toISOString() : null;
  } catch (err) {
    if (err?.code === '42P01') return null;
    throw err;
  }
}

function etapa({ id, nome, gravados, alvo, ausentes = 0, ultimo = null }) {
  const feitos = gravados;
  const faltam = Math.max(0, alvo - feitos);
  const pct = alvo > 0 ? Math.round((feitos / alvo) * 1000) / 10 : 100;
  return { id, nome, gravados, ausentes, alvo, faltam, pct, ultimo };
}

async function lerProgressoArquivo() {
  try {
    return JSON.parse(await readFile(PROGRESS_PATH, 'utf8'));
  } catch {
    return null;
  }
}

async function lerLog() {
  try {
    const nomes = (await readdir(LOG_DIR)).filter((n) => /^sync-faltantes.*\.log$/.test(n));
    if (!nomes.length) return null;
    const ranked = await Promise.all(
      nomes.map(async (n) => {
        const path = join(LOG_DIR, n);
        return { path, st: await stat(path) };
      }),
    );
    ranked.sort((a, b) => a.st.mtimeMs - b.st.mtimeMs);
    const { path, st } = ranked.at(-1);
    const text = await readFile(path, 'utf8');
    const linhas = text.trimEnd().split(/\n/);
    const limpa = (l) => l.replace(/^\d{2}:\d{2}:\d{2}\s*/, '');
    const passos = linhas.map(limpa).filter((l) => l.startsWith('== ')).map((l) => l.slice(3));
    const falhas = linhas.filter((l) => /^\s*! /.test(limpa(l))).length;
    const progresso = [...linhas].reverse().find((l) => /… \d+\/\d+/.test(l)) || null;
    return {
      arquivo: path,
      atualizadoEm: st.mtime.toISOString(),
      passo: passos.at(-1) || null,
      falhas,
      progresso,
      cauda: linhas.slice(-20),
    };
  } catch {
    return null;
  }
}

export async function syncStatus() {
  const fid = lockedFranquiaId();
  const [
    orc,
    ped,
    nf,
    fat,
    orcDet,
    orcHist,
    pedDet,
    notaDet,
    notaXml,
    notaXmlAus,
    fatDet,
    cli,
    cliDet,
    cliHist,
    prod,
    bol,
    logi,
    logiDet,
    transp,
    transpDet,
    fluxo,
    orcAus,
    orcHistAus,
  ] = await Promise.all([
    count(`SELECT count(*)::int AS n FROM ${T}.orcamento WHERE franquia_id=$1`, [fid]),
    count(`SELECT count(*)::int AS n FROM ${T}.pedido WHERE franquia_id=$1`, [fid]),
    count(`SELECT count(*)::int AS n FROM ${T}.nota_fiscal WHERE franquia_id=$1`, [fid]),
    count(`SELECT count(*)::int AS n FROM ${T}.conta_receber WHERE franquia_id=$1`, [fid]),
    recursoCount(fid, 'orcamento_detalhe'),
    recursoCount(fid, 'orcamento_historico'),
    recursoCount(fid, 'pedido_detalhe'),
    recursoCount(fid, 'nota_detalhe'),
    countXml(
      `SELECT count(*)::int AS n FROM ${T}.nota_fiscal_xml x
       JOIN ${T}.nota_fiscal n ON n.id=x.nota_id
       WHERE n.franquia_id=$1 AND COALESCE(x.xml,'') <> ''`,
      [fid],
    ),
    countXml(
      `SELECT count(*)::int AS n FROM ${T}.nota_fiscal_xml x
       JOIN ${T}.nota_fiscal n ON n.id=x.nota_id
       WHERE n.franquia_id=$1 AND COALESCE(x.xml,'') = ''`,
      [fid],
    ),
    recursoCount(fid, 'fatura_detalhe'),
    recursoCount(fid, 'cliente'),
    recursoCount(fid, 'cliente_detalhe'),
    recursoCount(fid, 'cliente_historico'),
    recursoCount(fid, 'produto'),
    recursoCount(fid, 'boleto'),
    recursoCount(fid, 'logistica'),
    recursoCount(fid, 'logistica_detalhe'),
    recursoCount(fid, 'transportadora'),
    recursoCount(fid, 'transportadora_detalhe'),
    recursoCount(fid, 'fluxo'),
    recursoAusente(fid, 'orcamento_detalhe'),
    recursoAusente(fid, 'orcamento_historico'),
  ]);

  const etapas = [
    etapa({ id: 'orcamento_detalhe', nome: 'Detalhe do orçamento', gravados: orcDet, alvo: orc, ausentes: orcAus, ultimo: await ultimoRecurso(fid, 'orcamento_detalhe') }),
    etapa({ id: 'orcamento_historico', nome: 'Histórico do orçamento', gravados: orcHist, alvo: orc, ausentes: orcHistAus, ultimo: await ultimoRecurso(fid, 'orcamento_historico') }),
    etapa({ id: 'pedido_detalhe', nome: 'Detalhe do pedido', gravados: pedDet, alvo: ped, ultimo: await ultimoRecurso(fid, 'pedido_detalhe') }),
    etapa({ id: 'nota_detalhe', nome: 'Detalhe da nota', gravados: notaDet, alvo: nf, ultimo: await ultimoRecurso(fid, 'nota_detalhe') }),
    etapa({
      id: 'nota_xml',
      nome: 'XML da nota',
      gravados: notaXml + notaXmlAus,
      alvo: nf,
      ausentes: notaXmlAus,
      ultimo: await ultimoXml(fid),
    }),
    etapa({ id: 'fatura_detalhe', nome: 'Detalhe da fatura', gravados: fatDet, alvo: fat, ultimo: await ultimoRecurso(fid, 'fatura_detalhe') }),
    etapa({ id: 'cliente', nome: 'Clientes', gravados: cli, alvo: cli, ultimo: await ultimoRecurso(fid, 'cliente') }),
    etapa({ id: 'cliente_detalhe', nome: 'Detalhe do cliente', gravados: cliDet, alvo: cli, ultimo: await ultimoRecurso(fid, 'cliente_detalhe') }),
    etapa({ id: 'cliente_historico', nome: 'Histórico do cliente', gravados: cliHist, alvo: cli, ultimo: await ultimoRecurso(fid, 'cliente_historico') }),
    etapa({ id: 'produto', nome: 'Produtos', gravados: prod, alvo: prod, ultimo: await ultimoRecurso(fid, 'produto') }),
    etapa({ id: 'boleto', nome: 'Boletos', gravados: bol, alvo: bol, ultimo: await ultimoRecurso(fid, 'boleto') }),
    etapa({ id: 'logistica', nome: 'Logística', gravados: logi, alvo: logi, ultimo: await ultimoRecurso(fid, 'logistica') }),
    etapa({ id: 'logistica_detalhe', nome: 'Detalhe da logística', gravados: logiDet, alvo: ped, ultimo: await ultimoRecurso(fid, 'logistica_detalhe') }),
    etapa({ id: 'transportadora', nome: 'Transportadoras', gravados: transp, alvo: transp, ultimo: await ultimoRecurso(fid, 'transportadora') }),
    etapa({ id: 'transportadora_detalhe', nome: 'Detalhe da transportadora', gravados: transpDet, alvo: transp, ultimo: await ultimoRecurso(fid, 'transportadora_detalhe') }),
    etapa({ id: 'fluxo', nome: 'Fluxo previsto', gravados: fluxo, alvo: fluxo, ultimo: await ultimoRecurso(fid, 'fluxo') }),
  ];

  const faltam = etapas.reduce((s, e) => s + e.faltam, 0);
  const alvo = etapas.reduce((s, e) => s + e.alvo, 0);
  const gravados = etapas.reduce((s, e) => s + e.gravados, 0);

  return {
    ok: true,
    fonte: 'postgres · portal_franqueado',
    franquiaId: fid,
    agora: new Date().toISOString(),
    resumo: { gravados, alvo, faltam, pct: alvo ? Math.round((gravados / alvo) * 1000) / 10 : 100 },
    funil: { orcamentos: orc, pedidos: ped, notas: nf, faturas: fat },
    etapas,
    progresso: await lerProgressoArquivo(),
    log: await lerLog(),
  };
}
