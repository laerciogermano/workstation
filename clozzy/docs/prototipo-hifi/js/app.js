/* galeria por épico, filtro de persona, temas, rastreio e modo navegável */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const PERSONAS = { viewer: 'Viewer / Stalker', assinante: 'Assinante', flertador: 'Flertador', influencer: 'Influencer', vendedor: 'Vendedor', agente: 'Agente de marketing', afiliado: 'Afiliado', comum: 'Comum' };
/* cores e papéis de marca/identidade-final/tokens.css */
const THEMES = [
  { id: 'preto', nome: 'Preto', sw: ['#000', '#fff', '#E0005A', '#7C48C4'], desc: 'Padrão. O app nasce no preto: botão branco, rosa só em detalhe e roxo no lado da criadora.' },
  { id: 'meia-rosa', nome: 'Meia-rosa', sw: ['#000', '#fff', '#E0005A', '#69C353'], desc: 'O mesmo preto com o arco rosa em tudo, inclusive no Studio. Sem roxo.' },
  { id: 'branco', nome: 'Branco', sw: ['#fff', '#000', '#E0005A', '#7C48C4'], desc: 'Branco com texto preto e Pink Deep no botão. Studio troca o rosa pelo roxo.' },
  { id: 'branco-preto', nome: 'Branco preto', sw: ['#fff', '#000', '#E0005A', '#7C48C4'], desc: 'O Branco com botão preto; ícones do menu pretos, rosa só no selecionado; no Studio o detalhe é roxo.' },
  { id: 'branco-preto-rosa', nome: 'Branco preto rosa', sw: ['#E0005A', '#000', '#fff', '#7C48C4'], desc: 'O Branco preto com ícones do menu em Pink Deep, Criar cinza e texto dos botões pretos em branco; no Studio, roxo.' },
  { id: 'branco-rosa-borda', nome: 'Branco rosa borda', sw: ['#fff', '#E0E0E0', '#E0005A', '#000'], desc: 'Como o Branco preto rosa, mas botão branco com borda cinza e texto preto. Ícones do menu em Pink Deep; no Studio, roxo.' },
  { id: 'branco-cinza', nome: 'Branco cinza', sw: ['#fff', '#D4D4D4', '#E0005A', '#7C48C4'], desc: 'Botão cinza; selecionado e hover em preto com texto branco. Card do Random Call preto com botão branco. Pink Deep só em detalhe; no Studio, roxo.' },
  { id: 'invertido', nome: 'Invertido', sw: ['#fff', '#000', '#E0005A', '#7C48C4'], desc: 'Espelho do Preto: preto vira branco e branco vira preto. Rosa, roxo e verde ficam iguais.' },
  { id: 'rosa', nome: 'Pink', sw: ['#E0005A', '#fff'], desc: 'Pink Deep em tudo e tudo branco em cima. Sem preto e sem verde.' },
  { id: 'roxo', nome: 'Roxo', sw: ['#7C48C4', '#fff'], desc: 'Roxo inteiro com tudo branco. Pensado para a criadora, vale para o app todo.' },
];
/* a versão web (web/) troca moldura e medidas por window.CFG */
const CFG = window.CFG || {};

const META = {};
EPS.forEach((e) => e.s.forEach(([id, name, p, funcs]) => { META[id] = { id, name, p, funcs, ep: e }; }));
const ORDER = Object.keys(META);
let active = new Set(Object.keys(PERSONAS));
const visible = () => ORDER.filter((id) => META[id].p.some((p) => active.has(p)));

function savedTheme() {
  let s = new URLSearchParams(location.search).get('tema');
  if (!s) { try { s = localStorage.getItem('cz-hifi-tema'); } catch (e) { s = null; } }
  return THEMES.some((t) => t.id === s) ? s : 'preto';
}
let theme = savedTheme();

/* troca os arquivos da marca conforme o fundo; telas de foto continuam na versão do preto */
function brandFor(html, cls, t) {
  const photo = cls.includes('photo');
  if (cls === 'pink' || (photo && !html.includes('class="sheet"'))) return html;
  const flat = t === 'rosa' || t === 'roxo';
  if (flat) html = html.replace(/close-estrela\.svg/g, `close-estrela-${t}.svg`);
  if (photo) return html; /* o logo sobre foto fica na pílula preta */
  const logos = /(logo-estrela|simbolo)-(criadora-no-preto|preto)-transparente/g;
  if (flat) return html.replace(logos, '$1-uma-cor-branca-transparente');
  if (t.startsWith('branco') || t === 'invertido') return html.replace(logos, (m, peca, v) => `${peca}-${v === 'preto' ? 'branco' : 'uma-cor-preta'}-transparente`);
  if (t === 'meia-rosa') return html.replace(/(logo-estrela|simbolo)-criadora-no-preto/g, '$1-preto');
  return html;
}

const STATUS = '<div class="status-bar"><span>9:41</span><i class="island"></i><span class="sys-ic"><svg viewBox="0 0 18 12"><path d="M0 8h3v4H0zM5 5.5h3V12H5zM10 3h3v9h-3zM15 0h3v12h-3z"/></svg><svg viewBox="0 0 26 12"><rect x="1" y="1" width="21" height="10" rx="3" fill="none" stroke="currentColor" opacity=".5"/><path d="M3 3h15v6H3zM23.5 4H25v4h-1.5z"/></svg></span></div>';
const mobilePhone = (id, t = theme) => {
  const s = (CFG.mobile || SCREENS)[id];
  const inner = s ? brandFor(s.html, s.cls, t) : `<div class="body center"><p>${id} sem tela</p></div>`;
  return `<div class="phone" data-t="${t}"><div class="screen ${s ? s.cls : ''}" data-screen="${id}">${STATUS}${inner}<i class="homebar"></i></div></div>`;
};
const phone = (id, t = theme) => (CFG.frame ? CFG.frame(id, t) : mobilePhone(id, t));

/* a seção "Publicar foto" não tem número de épico */
const epNum = (e) => (e.id === 'PUB' ? '+' : e.id.slice(2));
const epCode = (e) => (e.id === 'PUB' ? '' : `${e.id} · `);

/* ---------- galeria ---------- */
const painted = new Set();
function paintThumb(t) { t.innerHTML = phone(t.parentElement.dataset.id); t.firstElementChild.inert = true; painted.add(t); }

function build() {
  $('#nav').innerHTML = EPS.map((e) => `<a href="#${e.id.toLowerCase()}"><b>${epNum(e)}</b>${e.t}</a>`).join('') + '<a href="#decisoes">Decisões</a><a href="#rastreio">Rastreio</a>';
  $('#personas').innerHTML = Object.entries(PERSONAS).map(([k, v]) => `<label><input type="checkbox" value="${k}" checked>${v}</label>`).join('');
  $('#gallery').innerHTML = EPS.map((e) => `<section class="wrap ep" id="${e.id.toLowerCase()}"><header><span class="num">${epNum(e)}</span><div><h2>${e.t}</h2><p>${e.d}</p></div><button type="button" class="sbtn sm" data-ep="${e.id}">Navegar →</button></header><div class="strip">${e.s.map(([id, name]) => `<article class="shot" data-id="${id}"><div class="thumbph" tabindex="0" role="button" aria-label="Abrir ${id} ${name}"></div><footer><code>${id}</code><b>${name}</b></footer></article>`).join('')}</div></section>`).join('');
  const io = new IntersectionObserver((es) => es.forEach((x) => {
    if (!x.isIntersecting) return;
    io.unobserve(x.target); paintThumb(x.target);
  }), { rootMargin: '600px' });
  $$('.thumbph').forEach((t) => io.observe(t));

  $$('[data-themes]').forEach((box) => box.insertAdjacentHTML('beforeend', THEMES.map((t) => `<button type="button" class="tdot" data-theme-id="${t.id}" title="${t.nome}" aria-label="Tema ${t.nome}"><i style="--a:${t.sw[0]};--b:${t.sw[t.id === 'meia-rosa' || t.id === 'branco' ? 2 : 1]}"></i><span>${t.nome}</span></button>`).join('')));

  $('#plist').innerHTML = `<img class="wm" src="${A}brand/logo-horizontal-preto-transparente.svg" alt="Clozzy">` + EPS.map((e) => `<div data-g="${e.id}"><h4>${epCode(e)}${e.t}</h4>${e.s.map(([id, n]) => `<button type="button" data-open="${id}"><code>${id}</code>${n}</button>`).join('')}</div>`).join('');
  $('#jump').innerHTML = EPS.map((e) => `<optgroup label="${epCode(e)}${e.t}">${e.s.map(([id, n]) => `<option value="${id}">${id} · ${n}</option>`).join('')}</optgroup>`).join('');
  $('#trace').innerHTML = ORDER.map((id) => { const m = META[id]; return `<tr data-open="${id}" tabindex="0"><td>${id}</td><td>${m.name}</td><td>${epCode(m.ep)}${m.ep.t}</td><td>${m.p.map((p) => PERSONAS[p]).join(', ')}</td></tr>`; }).join('');
  $('#st-screens').textContent = ORDER.length;
  $('#st-eps').textContent = EPS.filter((e) => e.id !== 'PUB').length;
  $('#st-p').textContent = Object.keys(PERSONAS).length;
  $('#st-themes').textContent = THEMES.length;
  markTheme();
  filter();
}

function filter() {
  const ok = new Set(visible());
  $$('.shot').forEach((s) => { s.hidden = !ok.has(s.dataset.id); });
  $$('.ep').forEach((e) => { e.hidden = !$$('.shot', e).some((s) => !s.hidden); });
  $$('#plist [data-open], #trace [data-open]').forEach((b) => { b.hidden = !ok.has(b.dataset.open); });
  $$('#plist [data-g]').forEach((g) => { g.hidden = !$$('[data-open]', g).some((b) => !b.hidden); });
  $('#none').hidden = ok.size > 0;
  $('#count').textContent = `${ok.size} de ${ORDER.length} telas`;
}

/* ---------- temas ---------- */
function markTheme() {
  $$('.tdot').forEach((d) => d.classList.toggle('on', d.dataset.themeId === theme));
}
function applyTheme(id) {
  if (!THEMES.some((t) => t.id === id)) return;
  theme = id;
  try { localStorage.setItem('cz-hifi-tema', id); } catch (e) { /* sem armazenamento */ }
  painted.forEach(paintThumb);
  if (cur) $('#live').innerHTML = phone(cur);
  markTheme();
}

/* ---------- modo navegável ---------- */
let cur = null, hist = [], toastT;
const player = $('#player');
const isOpen = () => player.classList.contains('open');
const url = (hash) => location.pathname + location.search + (hash ? '#' + hash : '');

function show(id, push = true) {
  if (!META[id]) return;
  if (push && cur && cur !== id) hist.push(cur);
  cur = id;
  const m = META[id];
  $('#live').innerHTML = phone(id);
  $('#info').innerHTML = `<div class="code-xl">${m.id}</div><h2>${m.name}</h2><small>${epCode(m.ep)}${m.ep.t}</small><div class="tags">${m.p.map((p) => `<span>${PERSONAS[p]}</span>`).join('')}</div><ul>${m.funcs.map((f) => `<li>${f}</li>`).join('')}</ul>`;
  $('#jump').value = id;
  history.replaceState(null, '', url(id));
  $$('#plist [data-open]').forEach((b) => b.classList.toggle('on', b.dataset.open === id));
  if (!isOpen()) {
    player.classList.add('open'); document.body.classList.add('locked');
    requestAnimationFrame(() => requestAnimationFrame(fit)); setTimeout(fit, 80);
  }
  fit();
  const on = $('#plist [data-open].on');
  if (on) on.scrollIntoView({ block: 'nearest' });
}
const start = (id) => { hist = []; show(id, false); };
function close() {
  player.classList.remove('open', 'notes-open', 'hints'); cur = null; hist = [];
  document.body.classList.remove('locked');
  history.replaceState(null, '', url(''));
}
function step(d) {
  const v = visible(); if (!v.length) return;
  let i = v.indexOf(cur);
  if (i < 0) i = 0; else i = (i + d + v.length) % v.length;
  start(v[i]);
}
function goBack() { if (hist.length) show(hist.pop(), false); else step(-1); }
function fit() {
  if (!isOpen()) return;
  const st = $('#stage'), w = st.clientWidth, h = st.clientHeight;
  const [W, H] = CFG.size || [387, 800];
  const real = player.classList.contains('full') && (!CFG.fluid || CFG.fluid());
  const k = !w || !h || real ? 1 : Math.max(CFG.min || .35, Math.min(1, (h - (CFG.pad || 80)) / H, (w - (CFG.side || 24)) / W));
  st.style.setProperty('--k', k);
}
function notify(t) {
  const screens = $$('#live .screen');
  const clear = () => $$('#live .toast').forEach((n) => n.remove());
  clear();
  screens.forEach((scr) => scr.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${ico('check')}<span>${esc(t)}</span></div>`));
  clearTimeout(toastT); toastT = setTimeout(clear, 2200);
}

/* interações genéricas dentro do aparelho */
function onPhone(e) {
  const t = e.target.closest('[data-go],[data-back],[data-toast],[data-pick],[data-toggle],[data-radio],[data-multi],[data-like],[data-play],[data-up],[data-step],[data-call-stop]');
  if (!t) return;
  const scr = t.closest('.screen');
  if (t.matches('[data-pick]')) {
    $$('[data-pick]', t.parentElement).forEach((c) => c.classList.toggle('on', c === t));
    if (t.closest('.skin')) $('.mini-page', scr).dataset.skin = t.textContent.toLowerCase();
  }
  if (t.dataset.presence) $$('#live .screen').forEach((s) => { s.dataset.show = t.dataset.presence; $$('[data-presence]', s).forEach((c) => c.classList.toggle('on', c.dataset.presence === t.dataset.presence)); });
  if (t.matches('[data-toggle]')) $$('.sw,.cb', t).concat(t.matches('.call') ? [t] : []).forEach((s) => s.classList.toggle('on'));
  if (t.matches('[data-radio]')) {
    [...t.parentElement.children].forEach((c) => { c.classList.toggle('on', c === t); c.classList.toggle('sel', c === t); const r = $('.rd', c); if (r) r.classList.toggle('on', c === t); });
  }
  if (t.dataset.next) $('[data-continue]', scr).dataset.go = t.dataset.next;
  if (t.matches('[data-multi]')) t.classList.toggle('sel');
  if (t.matches('[data-like="1"]') && !t.dataset.go) t.classList.toggle('on');
  if (t.matches('[data-play]')) t.classList.toggle('playing');
  if (t.matches('[data-call-stop]')) {
    const paused = t.classList.toggle('paused');
    const label = $('span', t);
    const icon = $('.i', t);
    if (label) label.textContent = paused ? 'Play' : 'Stop';
    if (icon) icon.outerHTML = ico(paused ? 'play' : 'x');
    notify(paused ? 'Vídeo pausado' : 'Vídeo retomado');
  }
  if (t.matches('[data-up]')) { const r = t.closest('.row'); if (r.previousElementSibling) r.parentElement.insertBefore(r, r.previousElementSibling); }
  if (t.matches('[data-step]')) {
    const p = $('[data-price]', scr), v = Math.max(5, +p.dataset.price + +t.dataset.step);
    p.dataset.price = v.toFixed(2); p.textContent = 'R$ ' + v.toFixed(2).replace('.', ',');
  }
  const text = t.dataset.toast, to = t.dataset.go;
  if (to && to !== cur) show(to);
  else if (t.matches('[data-back]')) goBack();
  if (text) notify(text);
}

build();

$('#personas').addEventListener('change', () => { active = new Set($$('#personas input:checked').map((i) => i.value)); filter(); });
$('#all').onclick = () => { $$('#personas input').forEach((i) => { i.checked = true; }); active = new Set(Object.keys(PERSONAS)); filter(); };
$('#nobody').onclick = () => { $$('#personas input').forEach((i) => { i.checked = false; }); active = new Set(); filter(); };
$('#live').addEventListener('click', onPhone);
document.addEventListener('click', (e) => {
  if (e.target.closest('#live')) return;
  const th = e.target.closest('[data-theme-id]'); if (th) { applyTheme(th.dataset.themeId); return; }
  const st = e.target.closest('[data-start]'); if (st) { start(st.dataset.start); return; }
  const ep = e.target.closest('[data-ep]'); if (ep) { start($(`#${ep.dataset.ep.toLowerCase()} .shot:not([hidden])`).dataset.id); return; }
  const op = e.target.closest('[data-open]'); if (op) { start(op.dataset.open); return; }
  const th2 = e.target.closest('.thumbph'); if (th2) start(th2.parentElement.dataset.id);
});
$('#jump').onchange = (e) => start(e.target.value);
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);
$('#close').onclick = close;
$('#pn-toggle').onclick = () => player.classList.toggle('notes-open');
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.thumbph,tr[data-open]')) { e.preventDefault(); e.target.click(); return; }
  if (e.key.toLowerCase() === 't') applyTheme(THEMES[(THEMES.findIndex((t) => t.id === theme) + 1) % THEMES.length].id);
  if (!isOpen()) return;
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === 'Backspace') { e.preventDefault(); goBack(); }
  else if (e.key.toLowerCase() === 'h') player.classList.toggle('hints');
});
window.addEventListener('resize', fit);
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (META[h]) show(h); });
if (META[location.hash.slice(1)]) show(location.hash.slice(1), false);
