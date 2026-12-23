#!/usr/bin/env node
// Coleta papelarias (nome, telefone, site, e-mail) no Google Maps para cada cidade de cidades.json.
// Uso: node scrape/papelarias.mjs --concurrency 4 [--query papelaria] [--limit 10] [--max-results 50] [--headless] [--no-email]
// Lojas já em lojas.jsonl (URL sem query) são puladas: dá para ampliar o teto sem perder o que já foi coletado.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : (argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[i + 1]); };
const CONC = +opt('concurrency', 2);
const DELAY = +opt('delay', 5);           // segundos entre lojas (+ aleatório até o mesmo valor)
const PORT = +opt('port', 9222);
const QUERY = opt('query', 'papelaria');
const LIMIT = +opt('limit', 0);
const RADIUS = +opt('radius', 25);        // km a partir do centro da cidade
const HEADLESS = argv.includes('--headless');
const NOEMAIL = argv.includes('--no-email');
const OUT = path.resolve(opt('out', path.join(ROOT, 'resultados')));
const defaultChrome = () => {
  const cands = [
    process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const c of cands) if (fs.existsSync(c)) return c;
  return cands[0];
};
const CHROME = opt('chrome', defaultChrome());
fs.mkdirSync(OUT, {recursive: true});
const JSONL = path.join(OUT, 'lojas.jsonl'), DONE = path.join(OUT, 'cidades_concluidas.txt');
const PROG = path.join(OUT, 'progresso.json');
const urlKey = u => String(u || '').split('?')[0];
const seenUrls = new Set();
if (fs.existsSync(JSONL)) {
  for (const l of fs.readFileSync(JSONL, 'utf8').split('\n')) {
    if (!l) continue;
    try { const k = urlKey(JSON.parse(l).url); if (k) seenUrls.add(k); } catch {}
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stats = {n: 0, lojas: 0, total: 0};
const logLines = [];
const workersBusy = {}; // wN -> {cidade, uf, fase, loja, i, n}
let lastProgWrite = 0;
const TZ = 'America/Sao_Paulo';
const horaBR = (d = new Date()) => d.toLocaleTimeString('pt-BR', { timeZone: TZ, hour12: false });
const log = (...a) => {
  const line = [horaBR(), ...a].join(' ');
  console.log(line);
  logLines.push(line); if (logLines.length > 80) logLines.shift();
  // espelha no JSON logo (throttle curto) pra o painel não parecer parado
  if (Date.now() - lastProgWrite > 1500) writeProgress();
};
function writeProgress(extra = {}) {
  lastProgWrite = Date.now();
  let lojas = 0, comTelefone = 0, comTelEmail = 0;
  try {
    if (fs.existsSync(JSONL)) {
      const rows = fs.readFileSync(JSONL, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
      const seen = new Set(), uniq = rows.filter(r => { const k = (r.url || '').split('?')[0]; if (seen.has(k)) return false; seen.add(k); return true; });
      lojas = uniq.length;
      comTelefone = uniq.filter(r => r.telefone).length;
      comTelEmail = uniq.filter(r => r.telefone && r.email).length;
    }
  } catch {}
  const workers = Object.entries(workersBusy)
    .sort((a, b) => +a[0] - +b[0])
    .map(([w, b]) => ({ w: +w, ...b }));
  const payload = {
    host: process.env.DOLIST_HOST || 'local',
    running: true,
    total: stats.total || 0,
    done: stats.n || 0,
    lojas, comTelefone, comTelEmail,
    updatedAt: new Date().toISOString(),
    workers,
    log: logLines.slice(-60),
    ...extra,
  };
  try { fs.writeFileSync(PROG, JSON.stringify(payload, null, 2)); } catch {}
}

// ---------- captcha: pausa todas as abas até você resolver na janela do Chrome ----------
let pausa = null;
function alerta(msg) {
  if (process.platform !== 'darwin') { log('CAPTCHA:', msg); return; }
  try {
    spawn('osascript', ['-e', `display notification "${msg}" with title "Captcha no Google Maps" sound name "Glass"`], {stdio: 'ignore'});
    spawn('say', ['-v', 'Luciana', 'Captcha. Resolva no Chrome.'], {stdio: 'ignore'});
  } catch {}
}
async function waitCaptcha(ev, send) {
  await sleep(800);
  const bloqueado = async () => (await ev('location.href').catch(() => '')).includes('/sorry/');
  if (!(await bloqueado())) return;
  if (!pausa) pausa = (async () => {
    log('\x07⚠ Google pediu captcha. Resolva na janela do Chrome (CDP); o script continua sozinho.');
    writeProgress({captcha: true});
    let n = 0;
    while (await bloqueado()) {
      if (n++ % 20 === 0) {
        alerta('Resolva o captcha na janela do Chrome');
        if (process.platform === 'darwin') {
          await send('Page.bringToFront').catch(() => {});
          spawn('open', ['-a', 'Google Chrome'], {stdio: 'ignore'});
        }
      }
      await sleep(3000);
    }
    log('Captcha resolvido, retomando em 30s'); await sleep(30000); pausa = null;
    writeProgress({captcha: false});
  })();
  await pausa;
}

// ---------- Chrome / CDP ----------
async function up() { try { return await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch { return null; } }
let chromeProc;
async function ensureChrome() {
  if (await up()) { log('Usando Chrome já aberto na porta', PORT); return; }
  const args = [
    `--remote-debugging-port=${PORT}`,
    '--remote-debugging-address=127.0.0.1',
    '--remote-allow-origins=*',
    `--user-data-dir=${path.join(OUT, 'chrome-profile')}`,
    '--no-first-run', '--no-default-browser-check',
    '--disable-dev-shm-usage', '--disable-gpu',
    '--lang=pt-BR', 'about:blank',
  ];
  // Chrome no Contabo (root) exige --no-sandbox
  if (process.getuid?.() === 0 || process.env.DOLIST_NO_SANDBOX === '1') args.unshift('--no-sandbox', '--disable-setuid-sandbox');
  if (HEADLESS) args.unshift('--headless=new');
  chromeProc = spawn(CHROME, args, {stdio: 'ignore', env: {...process.env}});
  for (let i = 0; i < 40; i++) { if (await up()) { log('Chrome iniciado'); return; } await sleep(500); }
  throw new Error('Não consegui abrir o Chrome com CDP');
}
const MINHAS = new Set();  // ids das abas que este script controla
const fechaAba = id => fetch(`http://127.0.0.1:${PORT}/json/close/${id}`).catch(() => {});
async function limparAbas() {  // fecha qualquer aba que não seja uma das abas dos workers
  try {
    if (!MINHAS.size) return;
    const tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
    const extras = tabs.filter(t => t.type === 'page' && !MINHAS.has(t.id));
    for (const t of extras) await fechaAba(t.id);
    if (extras.length) log(`Fechei ${extras.length} aba(s) extra(s); abas do script: ${MINHAS.size} (esperado ${CONC})`);
  } catch {}
}
async function newTab() {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, {method: 'PUT'});
  const t = await r.json(); MINHAS.add(t.id);
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); const p = pend.get(d.id); if (p) { pend.delete(d.id); p(d); } };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; const to = setTimeout(() => { pend.delete(i); rej(new Error('timeout CDP ' + method)); }, 45000);
    pend.set(i, d => { clearTimeout(to); res(d); }); ws.send(JSON.stringify({id: i, method, params}));
  });
  const ev = async expr => { const r = await send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise: true});
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text); return r.result?.result?.value; };
  const acceptConsent = async () => {
    const href = await ev('location.href').catch(() => '');
    if (!href.includes('consent.google')) return;
    await ev(`(() => {
      const btns = [...document.querySelectorAll('button,[role=button],input[type=submit]')];
      const prefer = [/aceitar tudo/i, /accept all/i, /i agree/i, /^aceitar$/i, /concordo/i];
      for (const re of prefer) {
        const hit = btns.find(b => re.test((b.innerText || b.value || '').trim()));
        if (hit) { hit.click(); return true; }
      }
      return false;
    })()`);
    for (let i = 0; i < 20; i++) {
      await sleep(400);
      if (!(await ev('location.href').catch(() => '')).includes('consent.google')) break;
    }
  };
  return {
    ev, send,
    nav: async url => {
      await send('Page.navigate', {url});
      await sleep(600);
      await acceptConsent();
      await waitCaptcha(ev, send);
      await send('Runtime.evaluate', {expression: "window.scrollTo(0,0);document.querySelector('div[role=feed]')?.scrollTo(0,0)"}).catch(() => {});
    },
    close: async () => { MINHAS.delete(t.id); try { ws.close(); } catch {} await fechaAba(t.id); },
  };
}

// ---------- extração no navegador ----------
const SCROLL = max => `(async()=>{const f=document.querySelector('div[role=feed]');if(!f)return -1;let last=-1,stable=0;
for(let i=0;i<50;i++){f.scrollTo(0,f.scrollHeight);await new Promise(r=>setTimeout(r,1300));
const n=f.querySelectorAll('a.hfpxzc').length;if(n>=${max}||/final da lista|chegou ao fim/i.test(f.innerText))break;
if(n===last){if(++stable>=3)break}else stable=0;last=n}return f.querySelectorAll('a.hfpxzc').length})()`;
const EXTRACT = `(()=>{const out=[];document.querySelectorAll('div.Nv2PK').forEach(c=>{const a=c.querySelector('a.hfpxzc');if(!a)return;
const lines=c.innerText.split('\\n').map(s=>s.trim()).filter(Boolean);
const ph=(c.innerText.match(/\\(?\\d{2}\\)?\\s?9?\\d{4}[-\\s]?\\d{4}/)||[])[0]||'';
const s=c.querySelector('a[data-value="Website"],a[data-value="Site"]');
const info=lines.find(t=>t.includes('·')&&!/Abre|Fecha|Aberto|Fechado/.test(t))||'';
out.push({nome:a.getAttribute('aria-label'),telefone:ph,site:s?s.href:'',info,url:a.href});});return JSON.stringify(out)})()`;

const km = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, dl = (c - a) * r, dn = (d - b) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

// ---------- e-mail pelo site ----------
const BAD = /\.(png|jpe?g|gif|svg|webp|css|js)$|sentry|wixpress|example\.|domain\.com|seuemail|email@email/i;
const SOCIAL = /(facebook|instagram|wa\.me|whatsapp|linktr\.ee|tiktok|youtube|twitter|x\.com|google)\./i;
function emailsOf(html) {
  const s = new Set();
  for (const m of html.matchAll(/mailto:([^"'?\s<>]+)/gi)) s.add(decodeURIComponent(m[1]).toLowerCase());
  for (const m of html.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) s.add(m[0].toLowerCase());
  return [...s].filter(e => !BAD.test(e) && /^[^@]+@[^@]+\.[a-z]{2,}$/.test(e));
}
async function get(url) {
  const r = await fetch(url, {signal: AbortSignal.timeout(10000), redirect: 'follow', headers: {'user-agent': 'Mozilla/5.0', 'accept-language': 'pt-BR'}});
  if (!r.ok || !/html|text/.test(r.headers.get('content-type') || '')) return '';
  return (await r.text()).slice(0, 1_500_000);
}
async function findEmail(site) {
  if (!site || SOCIAL.test(site)) return '';
  try {
    const u = new URL(site); const html = await get(u.origin + (u.pathname === '/' ? '' : u.pathname) + u.search).catch(() => '') || await get(u.origin).catch(() => '');
    let e = emailsOf(html); if (e.length) return e[0];
    const link = [...html.matchAll(/href=["']([^"']*(?:contato|contact|fale-conosco|sobre)[^"']*)["']/gi)].map(m => m[1])[0];
    const cands = [link && new URL(link, u.origin).href, u.origin + '/contato'].filter(Boolean);
    for (const c of cands) { e = emailsOf(await get(c).catch(() => '')); if (e.length) return e[0]; }
  } catch {}
  return '';
}

// ---------- processamento ----------
const done = new Set(fs.existsSync(DONE) ? fs.readFileSync(DONE, 'utf8').split('\n').filter(Boolean) : []);
let cities = JSON.parse(fs.readFileSync(path.join(ROOT, 'cidades.json'), 'utf8')).map(([nome, uf, pop, lat, lon]) => ({nome, uf, pop, lat, lon}));
cities = cities.filter(c => !done.has(`${c.nome}|${c.uf}`));
if (LIMIT) cities = cities.slice(0, LIMIT);

function setBusy(n, patch) {
  workersBusy[n] = { ...(workersBusy[n] || {}), ...patch, at: new Date().toISOString() };
}

async function doCity(tab, c, onItem, w) {
  const tag = `w${w} ${c.nome}-${c.uf}`;
  setBusy(w, { cidade: c.nome, uf: c.uf, fase: 'maps', loja: '', i: 0, n: 0 });
  log(`${tag}: abrindo Maps`);
  writeProgress();
  const url = `https://www.google.com/maps/search/${encodeURIComponent(QUERY + ' ' + c.nome + ' ' + c.uf)}/@${c.lat},${c.lon},13z?hl=pt-BR`;
  await tab.nav(url);
  setBusy(w, { fase: 'lista' });
  log(`${tag}: aguardando lista`);
  writeProgress();
  let ok = false;
  for (let i = 0; i < 20 && !ok; i++) { await sleep(700); ok = await tab.ev(`!!document.querySelector('div[role=feed] a.hfpxzc')`); }
  if (!ok) { log(`${tag}: lista vazia / sem resultados`); return []; }
  setBusy(w, { fase: 'scroll' });
  log(`${tag}: scroll da lista`);
  writeProgress();
  await tab.ev(SCROLL(+opt('max-results', 60)));
  const items = JSON.parse(await tab.ev(EXTRACT));
  await tab.ev(`document.querySelector('div[role=feed]')?.scrollTo(0,0);window.scrollTo(0,0)`);  // devolve o scroll ao topo
  const res = [];
  let skipped = 0;
  for (const it of items) {
    const m = it.url.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/);
    if (m && km(c.lat, c.lon, +m[1], +m[2]) > RADIUS) continue;
    if (seenUrls.has(urlKey(it.url))) { skipped++; continue; }
    res.push({cidade: c.nome, uf: c.uf, ...it, lat: m?.[1] || '', lon: m?.[2] || '', email: ''});
  }
  const comTel = res.filter(r => r.telefone);
  log(`${tag}: ${res.length} novas no raio, ${comTel.length} com telefone${skipped ? `, ${skipped} já coletadas` : ''}`);
  writeProgress();
  if (!NOEMAIL) {
    // o cartão da lista não traz o site: abre a página de cada loja (só as que têm telefone)
    let i = 0;
    for (const r of comTel) {
      i++;
      setBusy(w, { fase: 'email', loja: r.nome, i, n: comTel.length });
      log(`${tag}: e-mail ${i}/${comTel.length} ${(r.nome || '').slice(0, 40)}`);
      writeProgress();
      try {
        await tab.nav(r.url);
        for (let j = 0; j < 12; j++) {
          await sleep(500);
          const s = await tab.ev(`(()=>{const a=document.querySelector('a[data-item-id="authority"]');if(a)return a.href;return document.querySelector('h1')&&document.querySelector('button[data-item-id^="phone"],button[data-item-id="address"]')?'-':''})()`);
          if (s && (s !== '-' || j >= 5)) { r.site = s === '-' ? '' : s; break; }
        }
      } catch (e) { log(`${tag}: site falhou (${e.message})`); }
      r.email = await findEmail(r.site);
      log(`${tag}: ${(r.nome || '').slice(0, 36)} → ${r.email || (r.site ? 'sem e-mail' : 'sem site')}`);
      await sleep((DELAY + Math.random() * DELAY) * 1000);
      onItem(r);  // salva a loja assim que ela é concluída
      writeProgress();
    }
  }
  for (const r of res) if (!r.telefone || NOEMAIL) onItem(r);
  return res;
}

async function worker(n, queue, stats) {
  let tab = await newTab();
  while (queue.length) {
    const c = queue.shift();
    setBusy(n, { cidade: c.nome, uf: c.uf, fase: 'inicio', loja: '', i: 0, n: 0 });
    log(`w${n} ${c.nome}-${c.uf}: iniciando (${queue.length} na fila)`);
    writeProgress();
    for (let tent = 1; tent <= 2; tent++) {
      try {
        const res = await doCity(tab, c, r => {
          const k = urlKey(r.url);
          if (k && seenUrls.has(k)) return;
          fs.appendFileSync(JSONL, JSON.stringify(r) + '\n');
          if (k) seenUrls.add(k);
          exportCsv();
        }, n);
        fs.appendFileSync(DONE, `${c.nome}|${c.uf}\n`);
        stats.n++; stats.lojas += res.length; exportCsv();  // CSV atualizado a cada cidade
        const telEmail = res.filter(r => r.telefone && r.email).length;
        log(`[${stats.n}/${stats.total}] w${n} ${c.nome}-${c.uf}: ${res.length} lojas, ${telEmail} com tel+email`);
        delete workersBusy[n];
        writeProgress({ last: { cidade: c.nome, uf: c.uf, lojas: res.length, telEmail, at: new Date().toISOString() } });
        break;
      } catch (e) {
        log(`w${n} ${c.nome}-${c.uf} tentativa ${tent} falhou: ${e.message}`);
        setBusy(n, { fase: 'retry', loja: e.message.slice(0, 60) });
        writeProgress();
        await sleep(2000);
        try { await tab.close(); tab = await newTab(); } catch {}
      }
    }
    await sleep(500 + Math.random() * 1000);
  }
  delete workersBusy[n];
  writeProgress();
  await tab.close();
}

let lastExp = 0;
function exportCsv(force) {
  if (!force && Date.now() - lastExp < 5000) return; lastExp = Date.now();
  if (!fs.existsSync(JSONL)) return;
  const rows = fs.readFileSync(JSONL, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const seen = new Set(), uniq = rows.filter(r => { const k = r.url.split('?')[0]; if (seen.has(k)) return false; seen.add(k); return true; });
  const cols = ['cidade', 'uf', 'nome', 'telefone', 'email', 'site', 'info', 'lat', 'lon', 'url'];
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rs => [cols.join(';'), ...rs.map(r => cols.map(k => q(r[k])).join(';'))].join('\n');
  fs.writeFileSync(path.join(OUT, 'papelarias_todas.csv'), '\ufeff' + csv(uniq));
  const both = uniq.filter(r => r.telefone && r.email);
  fs.writeFileSync(path.join(OUT, 'papelarias_com_telefone_e_email.csv'), '\ufeff' + csv(both));
  if (!force) return;
  log(`CSV: ${uniq.length} lojas únicas, ${uniq.filter(r => r.telefone).length} com telefone, ${both.length} com telefone e e-mail -> ${OUT}`);
}

const totalLote = cities.length;
stats.n = done.size;
stats.total = done.size + totalLote;
await ensureChrome();
log(`${totalLote} cidades restantes (${done.size} já feitas), ${CONC} abas em paralelo, consulta "${QUERY}"`);
writeProgress({ startedAt: new Date().toISOString() });
const finish = async (code = 0) => {
  exportCsv(true);
  for (const id of [...MINHAS]) await fechaAba(id);
  writeProgress({ running: false, finishedAt: new Date().toISOString() });
  if (chromeProc) chromeProc.kill();
  process.exit(code);
};
process.on('SIGINT', () => finish(0));
process.on('SIGTERM', () => finish(0));
setInterval(limparAbas, 15000);
const queue = [...cities];
if (!cities.length) { log('Nada a fazer — todas as cidades já estão em cidades_concluidas.txt'); finish(0); }
await Promise.all(Array.from({length: Math.min(CONC, cities.length)}, (_, i) => worker(i + 1, queue, stats)));
finish(0);
