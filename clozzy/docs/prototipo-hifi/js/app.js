/* galeria por épico, filtro de persona, temas, rastreio e modo navegável */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const PERSONAS = { viewer: 'Viewer / Stalker', assinante: 'Assinante', flertador: 'Flertador', influencer: 'Influencer', vendedor: 'Vendedor', agente: 'Agente de marketing', afiliado: 'Afiliado', comum: 'Comum' };
/* cores e papéis de marca/identidade-final/tokens.css */
const THEMES = [
  { id: 'preto', nome: 'Preto', sw: ['#000', '#fff', '#E0005A', '#7C48C4'], desc: 'Padrão. O app nasce no preto: botão branco, rosa só em detalhe e roxo no lado da criadora.' },
  { id: 'branco-preto', nome: 'Branco preto', sw: ['#fff', '#000', '#E0005A', '#7C48C4'], desc: 'O Branco com botão preto; ícones do menu pretos, rosa só no selecionado; no Studio o detalhe é roxo.' },
];
/* a versão web (web/) troca moldura e medidas por window.CFG */
const CFG = window.CFG || {};

const META = {};
EPS.forEach((e) => e.s.forEach(([id, name, p, funcs]) => { META[id] = { id, name, p, funcs, ep: e }; }));
const ORDER = Object.keys(META);
/* o id é único (ep01f01); na tela aparece só o número dentro do épico (F01) */
const short = (id) => id.slice(-3).toUpperCase();
let active = new Set(Object.keys(PERSONAS));
/* épicos marcados no topo; nenhum marcado = todos */
function savedEps() {
  let s = new URLSearchParams(location.search).get('ep');
  if (s === null) { try { s = localStorage.getItem('cz-hifi-ep'); } catch (e) { s = null; } }
  return new Set((s || '').toUpperCase().split(',').filter((id) => EPS.some((e) => e.id === id)));
}
const picked = savedEps();
const visible = () => ORDER.filter((id) => (!picked.size || picked.has(META[id].ep.id)) && META[id].p.some((p) => active.has(p)));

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
  /* ep01f01 no claro: círculo preto */
  if (t.startsWith('branco') && html.includes('center boot')) html = html.replace('simbolo-preto-transparente', 'simbolo-branco-arco-preto');
  if (t.startsWith('branco') || t === 'invertido') return html.replace(logos, (m, peca, v) => `${peca}-${v === 'preto' ? 'branco' : 'uma-cor-preta'}-transparente`);
  if (t === 'meia-rosa') return html.replace(/(logo-estrela|simbolo)-criadora-no-preto/g, '$1-preto');
  return html;
}

const STATUS = '<div class="status-bar"><span>9:41</span><i class="island"></i><span class="sys-ic"><svg viewBox="0 0 18 12"><path d="M0 8h3v4H0zM5 5.5h3V12H5zM10 3h3v9h-3zM15 0h3v12h-3z"/></svg><svg viewBox="0 0 26 12"><rect x="1" y="1" width="21" height="10" rx="3" fill="none" stroke="currentColor" opacity=".5"/><path d="M3 3h15v6H3zM23.5 4H25v4h-1.5z"/></svg></span></div>';
/* chamada no celular (câmera e chat): sempre como no tema preto */
const DARK_CALL = ['ep02f02', 'ep02f03', 'ep02f04', 'ep02f05'];
const mobilePhone = (id, t = theme) => {
  const chosen = t; /* as caixas sobre a chamada seguem o tema escolhido */
  if (DARK_CALL.includes(id)) t = 'preto';
  const s = (CFG.mobile || SCREENS)[id];
  const inner = s ? brandFor(s.html, s.cls, t) : `<div class="body center"><p>${short(id)} sem tela</p></div>`;
  return `<div class="phone" data-t="${t}" data-chosen="${chosen}"><div class="screen ${s ? s.cls : ''}" data-screen="${id}">${STATUS}${inner}<i class="homebar"></i></div></div>`;
};
const phone = (id, t = theme, level = 0) => WF.on() ? WF.frame(id) : scopeEpic(CFG.frame ? CFG.frame(id, t) : mobilePhone(id, t), id, level); /* js/epic.js */

/* a seção "Publicar foto" não tem número de épico */
const epNum = (e) => (e.id === 'PUB' ? '+' : e.id.slice(2));
const epCode = (e) => (e.id === 'PUB' ? '' : `${e.id} · `);

/* ---------- galeria ---------- */
const painted = new Set();
function paintThumb(t) { t.innerHTML = phone(t.parentElement.dataset.id); t.firstElementChild.inert = true; painted.add(t); }

function build() {
  $('#nav').innerHTML = '<button type="button" data-sel="">Todos</button>' + EPS.map((e) => `<button type="button" data-sel="${e.id}"><b>${epNum(e)}</b>${e.t}</button>`).join('') + '<a href="#decisoes">Decisões</a><a href="#rastreio">Rastreio</a>';
  $('#personas').innerHTML = Object.entries(PERSONAS).map(([k, v]) => `<label><input type="checkbox" value="${k}" checked>${v}</label>`).join('');
  $('#gallery').innerHTML = EPS.map((e) => `<section class="wrap ep" id="${e.id.toLowerCase()}"><header><span class="num">${epNum(e)}</span><div><h2>${e.t}</h2><p>${e.d}</p></div><button type="button" class="sbtn sm" data-ep="${e.id}">Navegar →</button></header><div class="strip">${e.s.map(([id, name]) => `<article class="shot" data-id="${id}"><div class="thumbph" tabindex="0" role="button" aria-label="Abrir ${short(id)} ${name}"></div><footer><code>${short(id)}</code><b>${name}</b></footer></article>`).join('')}</div></section>`).join('');
  const io = new IntersectionObserver((es) => es.forEach((x) => {
    if (!x.isIntersecting) return;
    io.unobserve(x.target); paintThumb(x.target);
  }), { rootMargin: '600px' });
  $$('.thumbph').forEach((t) => io.observe(t));

  $$('[data-themes]').forEach((box) => box.insertAdjacentHTML('beforeend', THEMES.map((t) => `<button type="button" class="tdot" data-theme-id="${t.id}" title="${t.nome}" aria-label="Tema ${t.nome}"><i style="--a:${t.sw[0]};--b:${t.sw[t.id === 'meia-rosa' || t.id === 'branco' ? 2 : 1]}"></i><span>${t.nome}</span></button>`).join('')));

  $('#plist').innerHTML = `<img class="wm" src="${A}brand/logo-horizontal-preto-transparente.svg" alt="Clozzy">` + EPS.map((e) => `<div data-g="${e.id}"><h4>${epCode(e)}${e.t}</h4>${e.s.map(([id, n]) => `<button type="button" data-open="${id}"><code>${short(id)}</code>${n}</button>`).join('')}</div>`).join('');
  $('#jump').innerHTML = EPS.map((e) => `<optgroup label="${epCode(e)}${e.t}">${e.s.map(([id, n]) => `<option value="${id}">${short(id)} · ${n}</option>`).join('')}</optgroup>`).join('');
  $('#trace').innerHTML = ORDER.map((id) => { const m = META[id]; return `<tr data-open="${id}" tabindex="0"><td>${short(id)}</td><td>${m.name}</td><td>${epCode(m.ep)}${m.ep.t}</td><td>${m.p.map((p) => PERSONAS[p]).join(', ')}</td></tr>`; }).join('');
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
  $$('#jump option').forEach((o) => { o.hidden = o.disabled = !ok.has(o.value); });
  $$('#jump optgroup').forEach((g) => { g.hidden = !$$('option', g).some((o) => !o.hidden); });
  $$('#nav [data-sel]').forEach((b) => { const on = b.dataset.sel ? picked.has(b.dataset.sel) : !picked.size; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $$('#plist [data-g]').forEach((g) => { g.hidden = !$$('[data-open]', g).some((b) => !b.hidden); });
  $('#none').hidden = ok.size > 0;
  const n = picked.size;
  $('#count').textContent = `${n ? `${n} ${n > 1 ? 'épicos' : 'épico'} · ` : ''}${ok.size} de ${ORDER.length} telas`;
}

/* clicar marca ou desmarca o épico; "Todos" limpa a seleção */
function pickEp(id) {
  if (!id) picked.clear();
  else if (!picked.delete(id)) picked.add(id);
  const s = [...picked].join(',');
  try { localStorage.setItem('cz-hifi-ep', s); } catch (e) { /* sem armazenamento */ }
  const u = new URL(location.href);
  if (s) u.searchParams.set('ep', s); else u.searchParams.delete('ep');
  history.replaceState(null, '', u);
  filter();
  $$('.strip').forEach((x) => { x.scrollLeft = 0; });
  const g = $('#gallery'), bar = $('.bar-top').offsetHeight;
  if (g.getBoundingClientRect().top < bar) window.scrollTo({ top: g.offsetTop - bar });
}

/* ---------- temas ---------- */
function markTheme() {
  $$('.tdot').forEach((d) => d.classList.toggle('on', d.dataset.themeId === theme));
}
function applyTheme(id) {
  if (!THEMES.some((t) => t.id === id)) return;
  theme = id;
  try { localStorage.setItem('cz-hifi-tema', id); } catch (e) { /* sem armazenamento */ }
  repaint();
  markTheme();
}
/* redesenha o que já está na tela (troca de tema ou de visual) */
function repaint() {
  painted.forEach(paintThumb);
  if (cur) { $('#live').innerHTML = phone(cur, theme, level); placePip(); }
}

/* ---------- modo navegável ---------- */
let cur = null, hist = [], toastT, autoT;
/* épico alcançado na navegação: tocar não encolhe o menu; lista, setas e galeria recomeçam no épico da tela */
let level = 0;
const player = $('#player');
const isOpen = () => player.classList.contains('open');
const url = (hash) => location.pathname + location.search + (hash ? '#' + hash : '');

function show(id, push = true) {
  if (!META[id]) return;
  if (push && cur && cur !== id) hist.push(cur);
  cur = id;
  const m = META[id];
  level = Math.max(level, epicRank(id));
  $('#live').innerHTML = phone(id, theme, level);
  $('#info').innerHTML = `<div class="code-xl">${short(m.id)}</div><h2>${m.name}</h2><small>${epCode(m.ep)}${m.ep.t}</small><div class="tags">${m.p.map((p) => `<span>${PERSONAS[p]}</span>`).join('')}</div><ul>${m.funcs.map((f) => `<li>${f}</li>`).join('')}</ul>`;
  $('#jump').value = id;
  history.replaceState(null, '', url(id));
  $$('#plist [data-open]').forEach((b) => b.classList.toggle('on', b.dataset.open === id));
  if (!isOpen()) {
    player.classList.add('open'); document.body.classList.add('locked');
    requestAnimationFrame(() => requestAnimationFrame(fit)); setTimeout(fit, 80);
  }
  fit();
  placePip();
  const on = $('#plist [data-open].on');
  if (on) on.scrollIntoView({ block: 'nearest' });
}
const start = (id) => { hist = []; level = 0; show(id, false); };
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

/* tela que segue sozinha (data-auto); só quando se chega nela tocando, para dar para ver na lista */
function autoNext() {
  clearTimeout(autoT);
  const a = $('#live [data-auto]'), from = cur;
  if (a) autoT = setTimeout(() => { if (cur === from) show(a.dataset.auto, false); }, 1800);
}

/* você na chamada: PiP arrastável; a posição vale para as outras telas da chamada */
const pipAt = {}; /* por moldura: fração do espaço livre */
function pipBox(me) {
  /* a câmera pode ir a toda a tela: por cima do cabeçalho, do chat e dos controles */
  const rv = me.parentElement, gap = 8;
  return { rv, gap, top: 0, w: Math.max(0, rv.clientWidth - me.offsetWidth - gap * 2), h: Math.max(0, rv.clientHeight - me.offsetHeight - gap * 2), key: me.closest('.win') ? 'web' : 'mobile' };
}
function movePip(me, fx, fy) {
  const b = pipBox(me), clamp = (v) => Math.max(0, Math.min(1, v));
  pipAt[b.key] = [clamp(fx), clamp(fy)];
  Object.assign(me.style, { left: `${b.gap + pipAt[b.key][0] * b.w}px`, top: `${b.top + b.gap + pipAt[b.key][1] * b.h}px`, right: 'auto' });
}
function placePip() {
  $$('#live [data-pip]').forEach((me) => {
    const { key } = pipBox(me);
    if (pipWidth[key]) { me.dataset.base = me.offsetWidth; setPipWidth(me, pipWidth[key]); }
    if (pipAt[key]) movePip(me, ...pipAt[key]);
  });
}
function dragPip(e) {
  const me = e.target.closest('[data-pip]'); if (!me) return;
  e.preventDefault();
  if (e.target.closest('[data-grip]')) { sizePip(me, e); return; }
  const b = pipBox(me), k = b.rv.getBoundingClientRect().width / b.rv.offsetWidth || 1; /* o aparelho pode estar reduzido */
  const x = me.offsetLeft, y = me.offsetTop, sx = e.clientX, sy = e.clientY;
  const move = (m) => movePip(me, (x + (m.clientX - sx) / k - b.gap) / (b.w || 1), (y + (m.clientY - sy) / k - b.top - b.gap) / (b.h || 1));
  let moved = false;
  const up = (u) => {
    me.classList.remove('drag'); ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => me.removeEventListener(n, i ? up : move));
    /* um toque sem arrasto aumenta; no maior, volta ao original */
    moved = moved || Math.hypot(u.clientX - sx, u.clientY - sy) > 6;
    if (!moved && u.type === 'pointerup') setPipWidth(me, pipWidth[b.key] ? 0 : pipBase(me) * 2);
  };
  me.setPointerCapture(e.pointerId); me.classList.add('drag');
  me.addEventListener('pointermove', move); me.addEventListener('pointerup', up); me.addEventListener('pointercancel', up);
}

/* RN-13: tamanho livre em 9:16, com a borda direita parada; no original, volta ao estilo da folha */
const pipWidth = {}; /* por moldura */
function pipBase(me) {
  if (!pipWidth[pipBox(me).key]) me.dataset.base = me.offsetWidth;
  return +me.dataset.base || me.offsetWidth;
}
function setPipWidth(me, width, right = me.offsetLeft + me.offsetWidth) {
  const { rv, key } = pipBox(me), base = pipBase(me);
  const next = Math.min(width, rv.clientWidth, (rv.clientHeight * 9) / 16);
  pipWidth[key] = next > base ? next : 0;
  const w = pipWidth[key] || base;
  Object.assign(me.style, pipWidth[key] ? { width: `${w}px`, height: `${(w * 16) / 9}px`, zIndex: 20 } : { width: '', height: '', zIndex: '' });
  me.style.left = `${Math.max(0, Math.min(right - w, rv.clientWidth - w))}px`;
  me.style.top = `${Math.max(0, Math.min(me.offsetTop, rv.clientHeight - me.offsetHeight))}px`;
  me.style.right = 'auto';
}
function sizePip(me, e) {
  const b = pipBox(me), k = b.rv.getBoundingClientRect().width / b.rv.offsetWidth || 1;
  const base = pipBase(me), width = me.offsetWidth, right = me.offsetLeft + width, sx = e.clientX, sy = e.clientY;
  const move = (m) => {
    const across = (sx - m.clientX) / k, down = ((m.clientY - sy) / k) * (9 / 16);
    setPipWidth(me, Math.max(base, width + (Math.abs(across) > Math.abs(down) ? across : down)), right);
  };
  const up = () => ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => me.removeEventListener(n, i ? up : move));
  me.setPointerCapture(e.pointerId);
  me.addEventListener('pointermove', move); me.addEventListener('pointerup', up); me.addEventListener('pointercancel', up);
}

/* som de tirar foto, feito no aparelho */
let shutterAudio;
function playShutter() {
  if (!window.AudioContext) return;
  shutterAudio ??= new AudioContext();
  shutterAudio.resume();
  [[0, 0.9], [0.09, 0.6]].forEach(([delay, volume]) => {
    const buffer = shutterAudio.createBuffer(1, Math.ceil(shutterAudio.sampleRate * 0.05), shutterAudio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
    const source = shutterAudio.createBufferSource(), filter = shutterAudio.createBiquadFilter(), gain = shutterAudio.createGain();
    source.buffer = buffer; filter.type = 'highpass'; filter.frequency.value = 1200; gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(shutterAudio.destination);
    source.start(shutterAudio.currentTime + delay);
  });
}

/* interações genéricas dentro do aparelho */
function onPhone(e) {
  const t = e.target.closest('[data-go],[data-back],[data-toast],[data-pick],[data-toggle],[data-radio],[data-multi],[data-like],[data-play],[data-up],[data-step],[data-call-stop],[data-allow],[data-settheme],[data-report],[data-report-close],[data-unreport]');
  if (!t) return;
  if (t.dataset.settheme) { applyTheme(t.dataset.settheme); notify('Tema aplicado'); return; }
  const scr = t.closest('.screen');
  if (t.matches('[data-report]')) { playShutter(); $('.rpt', scr).hidden = false; return; }
  if (t.matches('[data-report-close]')) $('.rpt', scr).hidden = true;
  if (t.matches('[data-unreport]')) { t.closest('.row').remove(); notify('Denúncia removida'); return; }
  if (t.matches('[data-pick]')) {
    $$('[data-pick]', t.parentElement).forEach((c) => c.classList.toggle('on', c === t));
    if (t.closest('.skin')) $('.mini-page', scr).dataset.skin = t.textContent.toLowerCase();
  }
  if (t.matches('[data-toggle]')) $$('.sw,.cb', t).concat(t.matches('.call') ? [t] : []).forEach((s) => s.classList.toggle('on'));
  if (t.matches('[data-radio]')) {
    [...t.parentElement.children].forEach((c) => { c.classList.toggle('on', c === t); c.classList.toggle('sel', c === t); const r = $('.rd', c); if (r) r.classList.toggle('on', c === t); });
  }
  if (t.dataset.next) $('[data-continue]', scr).dataset.go = t.dataset.next;
  if (t.matches('[data-multi]')) t.classList.toggle('sel');
  if (t.matches('[data-like="1"]') && !t.dataset.go) t.classList.toggle('on');
  if (t.matches('[data-play]')) t.classList.toggle('playing');
  if (t.matches('[data-allow]')) { t.classList.remove('primary'); t.textContent = 'Permitido'; t.disabled = true; }
  if (t.matches('[data-call-stop]')) {
    const paused = t.classList.toggle('paused');
    const label = $('span', t);
    const icon = $('.i', t);
    if (label) label.textContent = paused ? t.dataset.playLabel || 'Voltar' : t.dataset.stopLabel || 'Stop';
    if (icon) icon.outerHTML = ico(paused ? 'phone' : t.dataset.stopIcon || 'x');
    t.setAttribute('aria-label', label.textContent);
    notify(paused ? 'Chamada desligada' : 'Chamada retomada');
  }
  if (t.matches('[data-up]')) { const r = t.closest('.row'); if (r.previousElementSibling) r.parentElement.insertBefore(r, r.previousElementSibling); }
  if (t.matches('[data-step]')) {
    const p = $('[data-price]', scr), v = Math.max(5, +p.dataset.price + +t.dataset.step);
    p.dataset.price = v.toFixed(2); p.textContent = 'R$ ' + v.toFixed(2).replace('.', ',');
  }
  const text = t.dataset.toast, to = t.dataset.go;
  if (to && to !== cur) { show(to); autoNext(); }
  else if (t.matches('[data-back]')) goBack();
  if (text) notify(text);
}

build();

$('#personas').addEventListener('change', () => { active = new Set($$('#personas input:checked').map((i) => i.value)); filter(); });
$('#all').onclick = () => { $$('#personas input').forEach((i) => { i.checked = true; }); active = new Set(Object.keys(PERSONAS)); filter(); };
$('#nobody').onclick = () => { $$('#personas input').forEach((i) => { i.checked = false; }); active = new Set(); filter(); };
$('#live').addEventListener('click', onPhone);
$('#live').addEventListener('pointerdown', dragPip);
document.addEventListener('click', (e) => {
  if (e.target.closest('#live')) return;
  const sel = e.target.closest('[data-sel]'); if (sel) { pickEp(sel.dataset.sel); return; }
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
