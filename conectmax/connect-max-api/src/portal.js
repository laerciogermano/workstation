import { homedir } from 'node:os';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isLoginPage, maxCurrentPage } from './html-utils.js';
import { sanitizePortalFranquia } from './franquia.js';

// Ritmo opcional: PORTAL_MIN_INTERVAL_MS serializa e espaça os GETs. Sem a env, o comportamento antigo permanece.
// Rollback: apagar comRitmo e voltar login/fetch* ao corpo direto.

const BASE = 'https://franqueado.conectmax.com';
const CONFIG_DIR =
  process.env.CONECTMAX_FRANQUEADO_CONFIG_DIR ||
  join(homedir(), '.config/conectmax-franqueado');
const CREDS_PATH = join(CONFIG_DIR, 'credentials.env');
const COOKIE_PATH = join(CONFIG_DIR, 'cookies.txt');

/** @type {{ user: string, pass: string } | null} */
let cachedCreds = null;

/** Só o sync liga isto (`PORTAL_MIN_INTERVAL_MS`). A API ao vivo não usa. */
const MIN_INTERVAL_MS = Math.max(0, Number(process.env.PORTAL_MIN_INTERVAL_MS || 0) || 0);
let ritmo = Promise.resolve();
let ultimoPedido = 0;

function comRitmo(fn) {
  if (!MIN_INTERVAL_MS) return fn();
  const run = ritmo.then(async () => {
    const espera = Math.max(0, ultimoPedido + MIN_INTERVAL_MS - Date.now());
    if (espera) await new Promise((r) => setTimeout(r, espera));
    try {
      return await fn();
    } finally {
      ultimoPedido = Date.now();
    }
  });
  ritmo = run.then(
    () => {},
    () => {},
  );
  return run;
}

async function loadCreds() {
  if (cachedCreds) return cachedCreds;
  const envUser = process.env.CONECTMAX_FRANQUEADO_USER;
  const envPass = process.env.CONECTMAX_FRANQUEADO_PASS;
  if (envUser && envPass) {
    cachedCreds = { user: envUser, pass: envPass };
    return cachedCreds;
  }
  const text = await readFile(CREDS_PATH, 'latin1');
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#') || !line.includes('=')) continue;
    const i = line.indexOf('=');
    const k = line.slice(0, i).trim();
    const v = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
    map[k] = v;
  }
  const user = map.CONECTMAX_FRANQUEADO_USER;
  const pass = map.CONECTMAX_FRANQUEADO_PASS;
  if (!user || !pass) {
    throw new Error(
      `faltando USER/PASS em env ou em ${CREDS_PATH}`,
    );
  }
  cachedCreds = { user, pass };
  return cachedCreds;
}

function pickCookie(res) {
  const fromGetSet = res.headers.getSetCookie?.() ?? [];
  const headers = fromGetSet.length
    ? fromGetSet
    : [res.headers.get('set-cookie')].filter(Boolean);
  const parts = [];
  for (const h of headers) {
    const nv = String(h).split(';')[0]?.trim();
    if (nv) parts.push(nv);
  }
  return parts.length ? parts.join('; ') : null;
}

async function saveCookie(cookie) {
  await mkdir(CONFIG_DIR, { recursive: true });
  await writeFile(COOKIE_PATH, `# portal-api Cookie header\n${cookie}\n`, {
    mode: 0o600,
  });
}

async function readSavedCookie() {
  try {
    const text = await readFile(COOKIE_PATH, 'utf8');
    const pairs = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      if (line.includes('\t')) {
        const cols = line.split('\t');
        if (cols.length >= 7) pairs.push(`${cols[5]}=${cols[6]}`);
        continue;
      }
      if (line.includes('=')) return line;
    }
    return pairs.length ? pairs.join('; ') : null;
  } catch {
    return null;
  }
}

async function loginAgora() {
  const { user, pass } = await loadCreds();
  const body = new URLSearchParams({ usuario: user, senha: pass });
  const res = await fetch(`${BASE}/franqueado/ajax/login.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    redirect: 'manual',
  });
  const text = await res.text();
  const cookie = pickCookie(res);
  if (!cookie || !/location/i.test(text)) {
    throw new Error(`login falhou: ${text.slice(0, 200)}`);
  }
  await saveCookie(cookie);
  return cookie;
}

export async function login() {
  return comRitmo(() => loginAgora());
}

async function ensureCookie(forceLogin = false) {
  if (forceLogin) return loginAgora();
  const saved = await readSavedCookie();
  if (saved) return saved;
  return loginAgora();
}

async function readHtml(res) {
  const buf = Buffer.from(await res.arrayBuffer());
  return buf.toString('latin1');
}

/**
 * @param {string} page
 * @param {Record<string, string|number|undefined|null>} query
 * @param {{ forceLogin?: boolean }} [opts]
 */
export async function fetchPageHtml(page, query = {}, opts = {}) {
  return comRitmo(() => fetchPageHtmlAgora(page, query, opts));
}

async function fetchPageHtmlAgora(page, query = {}, opts = {}) {
  let cookie = await ensureCookie(opts.forceLogin);
  // Só remove tentativa de outra franquia — lista segue a sessão (Campinas).
  const safeQuery = sanitizePortalFranquia(query);
  const url = new URL(`${BASE}/franqueado/`);
  url.searchParams.set('page', page);
  for (const [k, v] of Object.entries(safeQuery)) {
    if (v === undefined || v === null || v === '') continue;
    url.searchParams.set(k, String(v));
  }

  let res = await fetch(url, { headers: { Cookie: cookie }, redirect: 'follow' });
  let html = await readHtml(res);

  if (isLoginPage(html)) {
    cookie = await loginAgora();
    res = await fetch(url, { headers: { Cookie: cookie }, redirect: 'follow' });
    html = await readHtml(res);
  }
  if (isLoginPage(html)) throw new Error('sessão inválida após re-login');
  return { html, cookie, url: url.toString() };
}

/**
 * Busca 1 página ou todas (`all`).
 * @param {string} page
 * @param {Record<string, string|number|undefined|null>} query
 * @param {{ forceLogin?: boolean, all?: boolean, currentPage?: number }} [opts]
 */
/**
 * Página 1 = mais recentes no portal.
 * Com maxItems: anda página a página (1→N) até encher o teto — sem varrer tudo.
 */
export async function fetchPageHtmlPaginated(page, query = {}, opts = {}) {
  const base = sanitizePortalFranquia(query);
  const q = { ...base };
  if (opts.currentPage) q.current_page = opts.currentPage;

  const maxItems =
    Number(opts.maxItems) > 0 ? Math.floor(Number(opts.maxItems)) : 0;
  const parse = typeof opts.parse === 'function' ? opts.parse : null;

  if (maxItems && parse && !opts.currentPage) {
    const pages = [];
    const items = [];
    let last = 1;
    for (let p = 1; p <= last && items.length < maxItems; p++) {
      const next = await fetchPageHtml(
        page,
        { ...base, current_page: p },
        { forceLogin: p === 1 ? opts.forceLogin : false },
      );
      pages.push(next.html);
      if (p === 1) last = maxCurrentPage(next.html) || 1;
      items.push(...parse(next.html));
    }
    return {
      pages,
      html: pages.join('\n'),
      items,
      cookie: undefined,
    };
  }

  const first = await fetchPageHtml(page, q, opts);
  if (!opts.all) return { pages: [first.html], ...first };

  const last = maxCurrentPage(first.html);
  const pages = [first.html];
  for (let p = 2; p <= last; p++) {
    const next = await fetchPageHtml(page, { ...base, current_page: p }, {
      forceLogin: false,
    });
    pages.push(next.html);
  }
  return { pages, html: pages.join('\n'), cookie: first.cookie };
}

/**
 * @param {string} pathRel ex: /franqueado/ajax/faturamento/relatorio_excel.php
 * @param {Record<string, string|number|undefined|null>} query
 */
export async function fetchAjax(pathRel, query = {}, opts = {}) {
  return comRitmo(() => fetchAjaxAgora(pathRel, query, opts));
}

async function fetchAjaxAgora(pathRel, query = {}, opts = {}) {
  let cookie = await ensureCookie(opts.forceLogin);
  // Ajax: só sanitize aqui; quem precisa de id_franqueado passa via forcePortalFranquia no caller.
  const safeQuery = sanitizePortalFranquia(query);
  const method = (opts.method || 'GET').toUpperCase();
  const url = new URL(pathRel.startsWith('http') ? pathRel : `${BASE}${pathRel}`);
  /** @type {RequestInit} */
  const init = { headers: { Cookie: cookie }, redirect: 'follow', method };
  if (method === 'GET') {
    for (const [k, v] of Object.entries(safeQuery)) {
      if (v === undefined || v === null || v === '') continue;
      url.searchParams.set(k, String(v));
    }
  } else {
    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(safeQuery)) {
      if (v === undefined || v === null || v === '') continue;
      body.set(k, String(v));
    }
    init.headers = {
      Cookie: cookie,
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    init.body = body;
  }
  let res = await fetch(url, init);
  let body = await readHtml(res);
  if (isLoginPage(body)) {
    cookie = await loginAgora();
    init.headers = {
      ...(init.headers || {}),
      Cookie: cookie,
    };
    res = await fetch(url, init);
    body = await readHtml(res);
  }
  return { body, cookie, url: url.toString(), contentType: res.headers.get('content-type') };
}

/**
 * GET de arquivo (PDF/XML) com a sessão do portal, sem decodificar.
 * @param {string} pathRel
 * @param {Record<string, string|number>} query
 */
export async function fetchArquivo(pathRel, query = {}) {
  return comRitmo(() => fetchArquivoAgora(pathRel, query));
}

async function fetchArquivoAgora(pathRel, query = {}) {
  const url = new URL(`${BASE}${pathRel}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  const get = async (cookie) => {
    const res = await fetch(url, {
      headers: { Cookie: cookie },
      redirect: 'follow',
      signal: AbortSignal.timeout(60_000),
    });
    return { body: Buffer.from(await res.arrayBuffer()) };
  };
  let out = await get(await ensureCookie());
  if (isLoginPage(out.body.subarray(0, 20_000).toString('latin1'))) {
    out = await get(await loginAgora());
  }
  return out;
}

/** @deprecated use fetchPageHtml — mantido p/ compat */
export async function fetchContasAReceber(opts = {}) {
  const dataInicial = opts.dataInicial || '01/01/2025';
  const dataFinal = opts.dataFinal || '31/12/2026';
  const { html } = await fetchPageHtml(
    'contasareceber',
    { data_inicial: dataInicial, data_final: dataFinal },
    opts,
  );
  const { parseFaturasHtml } = await import('./parse-faturas.js');
  return { dataInicial, dataFinal, html, faturas: parseFaturasHtml(html) };
}

export { BASE };
