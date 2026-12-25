import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import {
  PROCESSOS_HTML_MAX,
  gravarProcessosHtml,
  validarHtmlProcessos,
} from './processos-html.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { authorize, isPublicPath } from './auth.js';
import { decidir } from './rbac.js';
import { INDICADORES_ROTAS, handleIndicadores } from './indicadores.js';
import {
  CAMPANHAS_ROTAS,
  ehRotaCampanhas,
  ehRotaEmailPublica,
  handleCampanhas,
  handleEmailPublico,
  iniciarEnvio,
} from './campanhas.js';
import { NOTA_ROTAS, ehRotaNota, handleNota } from './nota-arquivo.js';
import {
  AUTH_ROTAS,
  PRINCIPAL_CHAVE,
  ehLogin,
  ehRotaAuth,
  handleAuth,
  principalDoToken,
} from './usuarios.js';
import { CATALOG } from './catalog.js';
import { fetchAjax, fetchPageHtml, fetchPageHtmlPaginated } from './portal.js';
import { parseFaturasHtml } from './parse-faturas.js';
import { parseOrcamentosHtml } from './parse-orcamentos.js';
import { parsePedidosHtml } from './parse-pedidos.js';
import { parseNotasFiscaisHtml } from './parse-notas.js';
import { parseFaturamentoExcel } from './parse-faturamento.js';
import { parseFluxoPrevistoHtml } from './parse-fluxo.js';
import { parseChamadosHtml } from './parse-chamados.js';
import { parseNotificacoesHtml } from './parse-notificacoes.js';
import { parsePedidoDetalheHtml } from './parse-pedido-detalhe.js';
import { parsePedidoItensHtml } from './parse-pedido-itens.js';
import {
  deleteContatoCached,
  getContatoCached,
  setContatoCached,
} from './contato-cache.js';
import { editarPedido } from './pedido-editar.js';
import {
  PORTAL_GETS,
  camposDoFormulario,
  handlePortalGet,
  notaCompleta,
} from './portal-gets.js';
import { TRANSACOES_ROTAS, ehRotaTransacoes, handleTransacoes } from './transacoes.js';
import { ESTOQUE_ROTAS, ehRotaEstoque, handleEstoque } from './estoque.js';
import { CAPITAL_ROTAS, ehRotaCapital, handleCapital } from './capital.js';
import { CARTOES_ROTAS, ehRotaCartoes, handleCartoes } from './cartoes.js';
import { FLUXO_ROTAS, ehRotaFluxo, handleFluxo } from './fluxo-caixa.js';
import { LEADS_ROTAS, ehRotaLeads, handleLeads } from './leads.js';
import { KANBAN_ROTAS, ehRotaKanban, handleKanban } from './kanban.js';
import { VENDAS_ROTAS, ehRotaVendas, handleVendas } from './vendas.js';
import { CUSTOS_ROTAS, comCustos, ehRotaCustos, handleCustos, veCustos } from './pedido-custos.js';
import { comFreteNosPedidos } from './frete-logistica.js';
import { comValoresNaLogistica } from './logistica-valores.js';
import { getChecklists, patchChecklist } from './checklist.js';
import * as posVenda from './pos-venda.js';
import { assertCampinasPedido } from './db-dashboard.js';
import { DB_GETS, dbSyncedAt, handleDbGet } from './db-portal.js';
import { syncStatus } from './sync-status.js';
import { EXTRACT_LIMIT, capExtract } from './extract-limit.js';
import {
  LOCKED_FRANQUIA_ID,
  LOCKED_FRANQUIA_NOME,
  stripClientFranquia,
} from './franquia.js';

const PORT = Number(process.env.PORT || 4182);
const HOST = process.env.HOST || '127.0.0.1';
const SERVICE = 'connect-max-api';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const IMPLEMENTED = [
  'GET /',
  'GET /catalog',
  'GET /health',
  'GET /docs',
  'GET /dashboard',
  'GET /sync',
  'GET /processos',
  'PUT /processos',
  'GET /openapi.json',
  'GET /openapi.yaml',
  'GET /db',
  'GET /db/sync-status',
  'GET /faturas',
  'GET /orcamentos',
  'GET /pedidos',
  'GET /pedidos/:id',
  'PATCH /pedidos/:id',
  'GET /notas-fiscais',
  'GET /faturamento',
  'GET /fluxo-previsto',
  'GET /chamados',
  'GET /notificacoes',
  'GET /dashboard/resumo',
  'GET /checklist',
  'PATCH /checklist/:pedidoId',
  'GET /pos-venda/checklist',
  'GET /pos-venda/checklist/:pedidoId',
  'PATCH /pos-venda/checklist/:pedidoId',
  ...PORTAL_GETS,
  ...DB_GETS,
  ...ESTOQUE_ROTAS,
  ...CAPITAL_ROTAS,
  ...CARTOES_ROTAS,
  ...FLUXO_ROTAS,
  ...LEADS_ROTAS,
  ...CAMPANHAS_ROTAS,
  ...KANBAN_ROTAS,
  ...VENDAS_ROTAS,
  ...CUSTOS_ROTAS,
  ...NOTA_ROTAS,
  ...INDICADORES_ROTAS,
  ...TRANSACOES_ROTAS,
  ...AUTH_ROTAS,
];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Authorization, Content-Type, X-API-Key, Accept',
  'Access-Control-Max-Age': '86400',
};

function sendJson(res, status, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...CORS,
    ...extra,
  });
  res.end(JSON.stringify(body, null, 2));
}

/** Browser (Accept começa com text/html) recebe a seção; clientes JSON ficam no GET. */
function wantsHtml(req) {
  const first = String(req.headers.accept || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return first.startsWith('text/html');
}

function sendRaw(res, status, contentType, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...CORS,
    ...extra,
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 256 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw Object.assign(new Error('body muito grande'), { status: 400 });
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

async function readTextBody(req, maxBytes = PROCESSOS_HTML_MAX) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw Object.assign(new Error('body muito grande'), { status: 400 });
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** O relatório só responde com id_franqueado na URL (fetchAjax remove esse parâmetro da query). */
async function fetchFaturamento(range, idVendedor) {
  const qs = new URLSearchParams({
    id_franqueado: String(LOCKED_FRANQUIA_ID),
    page: 'faturamento',
    data_inicial: range.data_inicial,
    data_final: range.data_final,
  });
  if (idVendedor) qs.set('id_vendedor', idVendedor);
  const excel = await fetchAjax(`/franqueado/ajax/faturamento/relatorio_excel.php?${qs}`);
  if (!/Faturamento/.test(excel.body) || !/<table/i.test(excel.body)) {
    throw new Error('resposta inesperada de faturamento/relatorio_excel.php');
  }
  return parseFaturamentoExcel(excel.body);
}

function mesAtual() {
  const [ano, mes] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })
    .format(new Date())
    .split('-');
  const fim = new Date(Date.UTC(Number(ano), Number(mes), 0)).getUTCDate();
  return { data_inicial: `01/${mes}/${ano}`, data_final: `${fim}/${mes}/${ano}` };
}

function parseQuery(url) {
  return Object.fromEntries(new URL(url, 'http://local').searchParams.entries());
}

function dateRange(q) {
  return {
    data_inicial: q.data_inicial || q.from || '01/01/2025',
    data_final: q.data_final || q.to || '31/12/2026',
  };
}

function forceLogin(q) {
  return q.refresh === '1' || q.refresh === 'true';
}

/** Paginação do portal não é exposta: só enche até EXTRACT_LIMIT a partir da pág. 1 (mais novos). */
function wantAll(_q) {
  return false;
}

function filterStatus(items, status) {
  if (!status) return items;
  const needle = status.trim().toLowerCase();
  return items.filter((x) => String(x.status || '').toLowerCase() === needle);
}

function porStatus(items) {
  const out = {};
  for (const x of items) {
    const k = x.status || 'desconhecido';
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

function sumField(items, field = 'valor') {
  return Math.round(items.reduce((s, x) => s + (Number(x[field]) || 0), 0) * 100) / 100;
}

async function listPaginated(page, q, extraQuery, parse) {
  const range = dateRange(q);
  const query = {
    ...range,
    ...extraQuery,
    status: q.status_portal || undefined,
    id_vendedor: q.id_vendedor || undefined,
  };
  const currentPage = q.current_page ? Number(q.current_page) : undefined;
  const result = await fetchPageHtmlPaginated(page, query, {
    forceLogin: forceLogin(q),
    all: wantAll(q),
    currentPage,
    maxItems: currentPage ? 0 : EXTRACT_LIMIT,
    parse,
  });
  const items = Array.isArray(result.items)
    ? result.items
    : parse(result.html);
  return {
    range,
    pagesFetched: result.pages?.length || 1,
    items,
  };
}

async function fetchPedidoItens(pedidoId, opts = {}) {
  const { body } = await fetchAjax(
    '/franqueado/ajax/pedidos/produtos.php',
    { id_pedido: pedidoId },
    { forceLogin: opts.forceLogin, method: 'POST' },
  );
  return parsePedidoItensHtml(body);
}

async function fetchPedidoDetalhe(id, opts = {}) {
  const pedidoId = await assertCampinasPedido(id);
  const wantItens = opts.itens !== false;
  if (!opts.skipCache) {
    const cached = getContatoCached(pedidoId);
    if (cached && (!wantItens || Array.isArray(cached.itens))) {
      return { ...cached, _cache: true };
    }
  }
  const { html } = await fetchPageHtml(
    'pedidos_edicao',
    { id_pedido: pedidoId, action: 'visualizar' },
    { forceLogin: opts.forceLogin },
  );
  const detalhe = parsePedidoDetalheHtml(html, pedidoId);
  detalhe.campos = camposDoFormulario(html);
  if (wantItens) {
    detalhe.itens = await fetchPedidoItens(pedidoId, opts);
    detalhe.itensTotal = detalhe.itens.length;
  }
  setContatoCached(pedidoId, detalhe);
  return { ...detalhe, _cache: false };
}

async function enrichPedidosComItens(items, opts = {}) {
  const capped = capExtract(items);
  let fetched = 0;
  let cacheHits = 0;
  const out = [];
  for (const p of capped) {
    try {
      const d = await fetchPedidoDetalhe(p.id, { ...opts, itens: true });
      if (d._cache) cacheHits += 1;
      else fetched += 1;
      out.push({
        ...p,
        email: d.email ?? null,
        telefone: d.telefone ?? null,
        whatsapp: d.whatsapp ?? null,
        itens: d.itens || [],
        itensTotal: d.itensTotal || 0,
      });
    } catch (err) {
      out.push({
        ...p,
        itens: [],
        itensTotal: 0,
        itensErro: String(err?.message || err),
      });
    }
  }
  return {
    items: out,
    itensMeta: { pedidosComItens: out.length, fetched, cacheHits },
  };
}

async function enrichFaturasComContato(items, opts = {}) {
  const capped = capExtract(items);
  const ids = [
    ...new Set(
      capped.map((f) => f.pedido).filter((n) => Number.isFinite(Number(n))),
    ),
  ].slice(0, EXTRACT_LIMIT);
  const byPedido = new Map();
  let fetched = 0;
  let cacheHits = 0;
  for (const id of ids) {
    try {
      const d = await fetchPedidoDetalhe(id, opts);
      if (d._cache) cacheHits += 1;
      else fetched += 1;
      byPedido.set(Number(id), d);
    } catch (err) {
      byPedido.set(Number(id), { error: String(err?.message || err) });
    }
  }
  const enriched = capped.map((f) => {
    const d = f.pedido ? byPedido.get(Number(f.pedido)) : null;
    if (!d || d.error) {
      return {
        ...f,
        email: null,
        telefone: null,
        whatsapp: null,
        contatoErro: d?.error || (f.pedido ? null : 'sem pedido'),
      };
    }
    return {
      ...f,
      email: d.email ?? null,
      telefone: d.telefone ?? null,
      whatsapp: d.whatsapp ?? null,
    };
  });
  return {
    items: enriched,
    contatos: { pedidosUnicos: ids.length, fetched, cacheHits },
  };
}

const server = createServer(async (req, res) => {
  try {
    const path = (req.url || '/').split('?')[0];
    const q = stripClientFranquia(parseQuery(req.url || ''));

    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS);
      return res.end();
    }

    // links que vão dentro do e-mail: sem chave, quem autoriza é o token
    if (['GET', 'HEAD', 'POST'].includes(req.method) && ehRotaEmailPublica(path)) {
      const out = await handleEmailPublico(req.method, path);
      return sendRaw(res, out.status, out.tipo, out.corpo, { 'Cache-Control': 'no-store' });
    }

    const pedidoEdicaoMatch =
      req.method === 'PATCH' && path.match(/^\/pedidos\/(\d+)$/);
    const checklistMatch =
      req.method === 'PATCH' && path.match(/^\/checklist\/(\d+)$/);
    const posVendaMatch = path.match(/^\/pos-venda\/checklist\/(\d+)$/);
    const posVendaPatch = req.method === 'PATCH' && posVendaMatch;
    if (
      req.method !== 'GET' &&
      req.method !== 'HEAD' &&
      !ehRotaAuth(path) &&
      !(ehRotaTransacoes(path) && ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) &&
      !(ehRotaEstoque(path) && (req.method === 'POST' || req.method === 'PATCH')) &&
      !((ehRotaCapital(path) || ehRotaCartoes(path) || ehRotaFluxo(path) || ehRotaLeads(path) || ehRotaKanban(path) || ehRotaCampanhas(path)) &&
        ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) &&
      !(ehRotaVendas(path) && (req.method === 'POST' || req.method === 'PATCH')) &&
      !(ehRotaCustos(path) && req.method === 'PUT') &&
      !(ehRotaNota(path) && req.method === 'PUT') &&
      !(req.method === 'PUT' && path === '/processos') &&
      !pedidoEdicaoMatch &&
      !checklistMatch &&
      !posVendaPatch
    ) {
      return sendJson(res, 405, { error: 'method not allowed' });
    }

    if (path === '/pedidos' && wantsHtml(req)) {
      const html = await readFile(join(ROOT, 'pedidos.html'), 'utf8');
      if (req.method === 'HEAD') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          ...CORS,
        });
        return res.end();
      }
      return sendRaw(res, 200, 'text/html; charset=utf-8', html);
    }

    if (ehLogin(req.method, path)) {
      const remoto = String(req.socket.remoteAddress || '');
      const doProxy = /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(remoto);
      const ip = String((doProxy && req.headers['x-real-ip']) || remoto);
      return sendJson(res, 200, await handleAuth(req.method, path, null, () => readJsonBody(req), ip));
    }

    // Quem chama: chave de aplicação (acesso total de serviço) ou token de login (perfil + escopo).
    const auth = authorize(req, path);
    let principal = null;
    if (auth.ok) {
      principal = isPublicPath(path, req.method) ? null : PRINCIPAL_CHAVE;
    } else {
      const bearer = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
      principal = bearer ? await principalDoToken(bearer.trim()).catch(() => null) : null;
      if (!principal) return sendJson(res, auth.status, { error: auth.error });
    }
    if (principal) {
      const negado = decidir(principal, req.method, path);
      if (negado) return sendJson(res, negado.status, { error: negado.error });
    }

    if (ehRotaAuth(path)) {
      const out = await handleAuth(req.method, path, principal, () => readJsonBody(req), '');
      if (!out) return sendJson(res, 404, { error: 'not found', routes: AUTH_ROTAS });
      return sendJson(res, req.method === 'POST' && /^\/admin\/(usuarios|perfis)$/.test(path) ? 201 : 200, out);
    }

    if (ehRotaTransacoes(path)) {
      const out = await handleTransacoes(req.method, path, q, () => readJsonBody(req, 8 * 1024 * 1024));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: TRANSACOES_ROTAS });
      return sendJson(res, req.method === 'POST' && /^\/transacoes\/(categorias|regras)$/.test(path) ? 201 : 200, out);
    }

    if (ehRotaEstoque(path)) {
      const out = await handleEstoque(req.method, path, q, () => readJsonBody(req));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: ESTOQUE_ROTAS });
      return sendJson(res, req.method === 'POST' && path === '/estoque' ? 201 : 200, out);
    }

    if (ehRotaCapital(path)) {
      const out = await handleCapital(req.method, path, q, () => readJsonBody(req));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: CAPITAL_ROTAS });
      return sendJson(res, req.method === 'POST' && path === '/capital' ? 201 : 200, out);
    }

    if (ehRotaCartoes(path)) {
      const out = await handleCartoes(req.method, path, q, () => readJsonBody(req));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: CARTOES_ROTAS });
      return sendJson(res, req.method === 'POST' && /^\/cartoes(\/lancamentos)?$/.test(path) ? 201 : 200, out);
    }

    if (ehRotaFluxo(path)) {
      const out = await handleFluxo(req.method, path, q, () => readJsonBody(req, 8 * 1024 * 1024));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: FLUXO_ROTAS });
      return sendJson(res, req.method === 'POST' ? 201 : 200, out);
    }

    if (ehRotaLeads(path)) {
      const out = await handleLeads(req.method, path, q, () => readJsonBody(req, 8 * 1024 * 1024));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: LEADS_ROTAS });
      return sendJson(res, req.method === 'POST' && path === '/leads' ? 201 : 200, out);
    }

    if (ehRotaCampanhas(path)) {
      const out = await handleCampanhas(req.method, path, q, () => readJsonBody(req, 1024 * 1024));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: CAMPANHAS_ROTAS });
      return sendJson(res, req.method === 'POST' && path === '/campanhas' ? 201 : 200, out);
    }

    if (ehRotaKanban(path)) {
      const out = await handleKanban(req.method, path, q, () => readJsonBody(req));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: KANBAN_ROTAS });
      return sendJson(res, req.method === 'POST' ? 201 : 200, out);
    }

    if (req.method === 'GET' && path === '/indicadores') {
      return sendJson(res, 200, await handleIndicadores(q, principal));
    }

    if (ehRotaNota(path)) {
      const out = await handleNota(req, path, q, principal);
      if (out.json) return sendJson(res, 200, out.json);
      return sendRaw(res, 200, out.tipo, out.arquivo, { 'Content-Disposition': `attachment; filename="${out.nome}"` });
    }

    if (ehRotaCustos(path)) {
      return sendJson(res, 200, await handleCustos(req.method, path, principal, () => readJsonBody(req)));
    }

    if (ehRotaVendas(path)) {
      const out = await handleVendas(req.method, path, q, () => readJsonBody(req));
      if (!out) return sendJson(res, 404, { error: 'not found', routes: VENDAS_ROTAS });
      return sendJson(res, req.method === 'POST' && path === '/vendas' ? 201 : 200, out);
    }

    if (pedidoEdicaoMatch) {
      const campos = await readJsonBody(req);
      const pedidoId = await assertCampinasPedido(pedidoEdicaoMatch[1]);
      const dryRun = q.dry_run === '1' || q.dry_run === 'true';
      try {
        const result = await editarPedido(pedidoId, campos, { dryRun });
        const falhou = !dryRun && result.divergentes?.length;
        return sendJson(res, falhou ? 502 : 200, { pedidoId, ...result });
      } finally {
        if (!dryRun) deleteContatoCached(pedidoId);
      }
    }

    if (checklistMatch) {
      return sendJson(res, 200, await patchChecklist(checklistMatch[1], await readJsonBody(req)));
    }

    if (req.method === 'GET' && path === '/checklist') {
      return sendJson(res, 200, await getChecklists(q));
    }

    if (posVendaPatch) {
      return sendJson(res, 200, await posVenda.atualizar(Number(posVendaMatch[1]), await readJsonBody(req), { comCusto: veCustos(principal) }));
    }
    if (req.method === 'GET' && posVendaMatch) {
      return sendJson(res, 200, await posVenda.detalhar(Number(posVendaMatch[1]), { comCusto: veCustos(principal) }));
    }
    if (req.method === 'GET' && path === '/pos-venda/checklist') {
      return sendJson(res, 200, await posVenda.listar(q, { comCusto: veCustos(principal) }));
    }

    if (req.method === 'GET' && path === '/dashboard/resumo') {
      const mes = mesAtual();
      const range = {
        data_inicial: q.data_inicial || q.from || mes.data_inicial,
        data_final: q.data_final || q.to || mes.data_final,
      };
      const { porVendedor, detalhe } = await fetchFaturamento(range);
      const notas = {};
      for (const d of detalhe) notas[d.vendedor] = (notas[d.vendedor] || 0) + 1;
      const total = sumField(porVendedor, 'total');
      return sendJson(res, 200, {
        fonte: 'portal franqueado · faturamento',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        faturamento: total,
        somaDasNotas: sumField(detalhe, 'total'),
        totalNotas: detalhe.length,
        ranking: [...porVendedor]
          .sort((a, b) => (b.total || 0) - (a.total || 0))
          .map((v, i) => ({
            posicao: i + 1,
            vendedor: v.vendedor,
            faturamento: v.total,
            notas: notas[v.vendedor] || 0,
            participacao: total ? Math.round(((v.total || 0) / total) * 10000) / 100 : null,
          })),
      });
    }

    if (req.method === 'GET' && path === '/health') {
      return sendJson(res, 200, { ok: true, service: SERVICE });
    }

    if (req.method === 'GET' && (path === '/db' || path.startsWith('/db/'))) {
      const sub = path === '/db' ? '/' : path.slice(3).replace(/\/+$/, '') || '/';
      if (sub === '/') {
        return sendJson(res, 200, {
          ok: true,
          service: SERVICE,
          descricao: 'Mesmos contratos das rotas do portal, lidos do Postgres: GET /db/<rota> ≡ GET /<rota>',
          rotas: [...DB_GETS, 'GET /db/sync-status'],
        });
      }
      if (sub === '/sync-status') {
        return sendJson(res, 200, await syncStatus(), { 'X-Data-Source': 'postgres' });
      }
      const out = await handleDbGet(sub, q, principal);
      if (!out) return sendJson(res, 404, { error: 'not found', routes: DB_GETS });
      if (sub === '/pedidos' || /^\/pedidos\/\d+$/.test(sub)) {
        await comCustos(out, principal);
        await comFreteNosPedidos(out);
      }
      if (sub === '/logistica' || /^\/logistica\/\d+$/.test(sub)) {
        await comValoresNaLogistica(out, principal);
      }
      const headers = { 'X-Data-Source': 'postgres' };
      const syncedAt = await dbSyncedAt().catch(() => null);
      if (syncedAt) headers['X-Synced-At'] = syncedAt;
      if (out.raw) return sendRaw(res, 200, out.contentType, out.raw, headers);
      return sendJson(res, 200, out, headers);
    }

    if (req.method === 'GET' && path === '/docs') {
      const html = await readFile(join(ROOT, 'docs.html'), 'utf8');
      return sendRaw(res, 200, 'text/html; charset=utf-8', html);
    }

    if (req.method === 'GET' && (path === '/dashboard' || path === '/financeiro')) {
      const html = await readFile(join(ROOT, 'dashboard.html'), 'utf8');
      return sendRaw(res, 200, 'text/html; charset=utf-8', html);
    }

    if (req.method === 'GET' && path === '/sync') {
      const html = await readFile(join(ROOT, 'sync.html'), 'utf8');
      return sendRaw(res, 200, 'text/html; charset=utf-8', html);
    }

    if (req.method === 'GET' && path === '/processos') {
      const html = await readFile(join(ROOT, 'processos.html'), 'utf8');
      return sendRaw(res, 200, 'text/html; charset=utf-8', html);
    }

    if (req.method === 'PUT' && path === '/processos') {
      const html = validarHtmlProcessos(await readTextBody(req));
      return sendJson(res, 200, await gravarProcessosHtml(ROOT, html));
    }

    if (req.method === 'GET' && path === '/openapi.json') {
      const raw = await readFile(join(ROOT, 'openapi.json'), 'utf8');
      return sendRaw(res, 200, 'application/json; charset=utf-8', raw);
    }

    if (req.method === 'GET' && path === '/openapi.yaml') {
      const raw = await readFile(join(ROOT, 'openapi.yaml'), 'utf8');
      return sendRaw(res, 200, 'text/yaml; charset=utf-8', raw);
    }

    if (req.method === 'GET' && (path === '/' || path === '/catalog')) {
      return sendJson(res, 200, {
        ok: true,
        service: SERVICE,
        implementados: IMPLEMENTED,
        docs: '/docs',
        dashboard: '/dashboard',
        sync: '/sync',
        processos: '/processos',
        openapi: '/openapi.json',
        auth: 'Authorization: Bearer <API_KEY> ou X-API-Key',
        ...CATALOG,
      });
    }

    if (req.method === 'GET' && path === '/faturas') {
      if (q.pedido !== undefined && !/^\d+$/.test(q.pedido)) {
        return sendJson(res, 400, { error: 'pedido deve ser numérico' });
      }
      // Filtro por pedido procura em todo o período, salvo datas explícitas.
      const range = dateRange(
        q.pedido ? { data_inicial: '01/01/2020', data_final: '31/12/2035', ...q } : q,
      );
      const { html } = await fetchPageHtml(
        'contasareceber',
        { ...range, status: q.status_portal || undefined },
        { forceLogin: forceLogin(q) },
      );
      let todas = filterStatus(parseFaturasHtml(html), q.status);
      if (q.pedido) todas = todas.filter((f) => f.pedido === Number(q.pedido));
      let items = capExtract(todas);
      let contatos = undefined;
      if (q.contato === '1' || q.contato === 'true') {
        const enriched = await enrichFaturasComContato(items, {
          forceLogin: forceLogin(q),
        });
        items = enriched.items;
        contatos = enriched.contatos;
      }
      return sendJson(res, 200, {
        fonte: 'portal franqueado · contasareceber',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        total: items.length,
        totalValor: sumField(items, 'valor'),
        porStatus: porStatus(items),
        ...(contatos ? { contatos } : {}),
        faturas: items,
      });
    }

    const pedidoDetalheMatch = path.match(/^\/pedidos\/(\d+)$/);
    if (req.method === 'GET' && pedidoDetalheMatch) {
      const detalhe = await fetchPedidoDetalhe(pedidoDetalheMatch[1], {
        forceLogin: forceLogin(q),
        skipCache: q.refresh === '1' || q.refresh === 'true',
      });
      const { _cache, ...pedido } = detalhe;
      return sendJson(res, 200, await comFreteNosPedidos(await comCustos({
        fonte: 'portal franqueado · pedidos_edicao',
        cache: Boolean(_cache),
        pedido: { id: Number(pedidoDetalheMatch[1]), ...pedido },
      }, principal)));
    }

    if (req.method === 'GET' && path === '/orcamentos') {
      const { range, pagesFetched, items: raw } = await listPaginated(
        'orcamentos',
        q,
        {},
        parseOrcamentosHtml,
      );
      const items = capExtract(filterStatus(raw, q.status));
      return sendJson(res, 200, {
        fonte: 'portal franqueado · orcamentos',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        pagesFetched,
        total: items.length,
        totalValor: sumField(items, 'total'),
        porStatus: porStatus(items),
        orcamentos: items,
      });
    }

    if (req.method === 'GET' && path === '/pedidos') {
      if (q.numero !== undefined && !/^\d+$/.test(q.numero)) {
        return sendJson(res, 400, { error: 'numero deve ser numérico' });
      }
      const { range, pagesFetched, items: raw } = await listPaginated(
        'pedidos',
        q.numero ? { data_inicial: '01/01/2020', data_final: '31/12/2035', ...q } : q,
        { id_pedido: q.numero || undefined },
        parsePedidosHtml,
      );
      let items = capExtract(filterStatus(raw, q.status));
      if (q.numero) items = items.filter((p) => p.id === Number(q.numero));
      let itensMeta = undefined;
      if (q.itens !== '0' && q.itens !== 'false') {
        const enriched = await enrichPedidosComItens(items, {
          forceLogin: forceLogin(q),
        });
        items = enriched.items;
        itensMeta = enriched.itensMeta;
      }
      return sendJson(res, 200, await comFreteNosPedidos(await comCustos({
        fonte: 'portal franqueado · pedidos',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        pagesFetched,
        total: items.length,
        totalValor: sumField(items, 'total'),
        porStatus: porStatus(items),
        ...(itensMeta ? { itensMeta } : {}),
        pedidos: items,
      }, principal)));
    }

    if (req.method === 'GET' && path === '/notas-fiscais') {
      const { range, pagesFetched, items: raw } = await listPaginated(
        'notas_fiscais',
        q,
        {
          tipo: q.tipo || undefined,
          uf: q.uf || undefined,
        },
        parseNotasFiscaisHtml,
      );
      let items = capExtract(filterStatus(raw, q.status));
      if (q.detalhes === '1' || q.detalhes === 'true') {
        const completas = [];
        // De 4 em 4: cada nota abre a tela e mais uma chamada por produto e por parcela.
        for (let i = 0; i < items.length; i += 4) {
          completas.push(
            ...(await Promise.all(
              items.slice(i, i + 4).map(async (n) => {
                try {
                  return { ...n, detalhe: await notaCompleta(n.id) };
                } catch (err) {
                  console.error(err);
                  return { ...n, detalhe: null, detalheErro: 'não foi possível ler a nota no portal' };
                }
              }),
            )),
          );
        }
        items = completas;
      }
      return sendJson(res, 200, {
        fonte: 'portal franqueado · notas_fiscais',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        pagesFetched,
        total: items.length,
        totalValor: sumField(items, 'total'),
        porStatus: porStatus(items),
        notasFiscais: items,
      });
    }

    if (req.method === 'GET' && path === '/faturamento') {
      const range = dateRange(q);
      const parsed = await fetchFaturamento(range, q.id_vendedor);
      const porVendedor = capExtract(parsed.porVendedor);
      const detalhe = capExtract(parsed.detalhe);
      return sendJson(res, 200, {
        fonte: 'portal franqueado · faturamento',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        totalVendedores: porVendedor.length,
        totalDetalhe: detalhe.length,
        totalValor: sumField(parsed.detalhe, 'total'),
        porVendedor,
        detalhe,
      });
    }

    if (req.method === 'GET' && path === '/fluxo-previsto') {
      const data = q.data || q.mes || undefined;
      const { html } = await fetchPageHtml(
        'fluxo_previsto',
        data ? { data } : {},
        { forceLogin: forceLogin(q) },
      );
      const fluxo = parseFluxoPrevistoHtml(html);
      return sendJson(res, 200, {
        fonte: 'portal franqueado · fluxo_previsto',
        ...fluxo,
      });
    }

    if (req.method === 'GET' && path === '/chamados') {
      const range = dateRange(q);
      const { html } = await fetchPageHtml(
        'chamados',
        {
          ...range,
          status: q.status_portal || q.status || undefined,
        },
        { forceLogin: forceLogin(q) },
      );
      const items = capExtract(parseChamadosHtml(html));
      return sendJson(res, 200, {
        fonte: 'portal franqueado · chamados',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        total: items.length,
        porStatus: porStatus(items),
        chamados: items,
      });
    }

    if (req.method === 'GET' && path === '/notificacoes') {
      const range = dateRange(q);
      const { html } = await fetchPageHtml(
        'notificacoes',
        range,
        { forceLogin: forceLogin(q) },
      );
      const items = capExtract(parseNotificacoesHtml(html));
      return sendJson(res, 200, {
        fonte: 'portal franqueado · notificacoes',
        dataInicial: range.data_inicial,
        dataFinal: range.data_final,
        total: items.length,
        notificacoes: items,
      });
    }

    if (req.method === 'GET') {
      const out = await handlePortalGet(path, q);
      if (out?.raw) return sendRaw(res, 200, out.contentType, out.raw);
      if (out) {
        if (path === '/logistica' || /^\/logistica\/\d+$/.test(path)) {
          await comValoresNaLogistica(out, principal);
        }
        return sendJson(res, 200, out);
      }
    }

    sendJson(res, 404, { error: 'not found', routes: IMPLEMENTED });
  } catch (err) {
    console.error(err);
    const status = Number(err?.status) || 500;
    if (status === 400 || status === 403 || err?.expose) {
      return sendJson(res, status, { error: String(err.message || err), ...err.body });
    }
    sendJson(res, 500, { error: 'internal error' });
  }
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

server.listen(PORT, HOST, () => {
  console.log(`${SERVICE} http://${HOST}:${PORT}`);
  console.log(
    `franquia=${LOCKED_FRANQUIA_ID} (${LOCKED_FRANQUIA_NOME}) extractLimit=${EXTRACT_LIMIT}`,
  );
  console.log(IMPLEMENTED.join('  '));
  iniciarEnvio();
});
