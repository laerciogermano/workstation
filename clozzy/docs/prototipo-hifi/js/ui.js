/* Clozzy · protótipo de alta fidelidade — peças de UI (identidade final 1.0) */
'use strict';

/* ícones de linha, 24 × 24, traço 1,8, pontas redondas */
const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M10 6l6 6-6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  feed: '<rect x="4.5" y="4" width="15" height="7" rx="2.5"/><rect x="4.5" y="13" width="15" height="7" rx="2.5"/>',
  shorts: '<rect x="5" y="3.5" width="14" height="17" rx="4"/><path d="M10 9v6l5-3z"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  chat: '<path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H8.5z"/>',
  rooms: '<path d="M4 15V6.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2V11a2 2 0 0 1-2 2H7z"/><path d="M18 9.500a2 2 0 0 1 2 2V20l-3-2h-5.500a2 2 0 0 1-2-2"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.3 7.5-5.3s6.3 1.7 7.5 5.3"/>',
  users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.9-3 3-4.5 5.5-4.5s4.6 1.5 5.5 4.5"/><path d="M15 5.8a3.2 3.2 0 0 1 0 6.4M17 14.6c1.8.4 3 1.9 3.5 4.4"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  heart: '<path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z"/>',
  save: '<path d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.500-4-6.500 4V5.500a1 1 0 0 1 1-1z"/>',
  share: '<path d="M12 4v11M7.5 8.5L12 4l4.5 4.5"/><path d="M6 12.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-6.5"/>',
  send: '<path d="M4.500 12L19.500 5l-5 15-3-6.500z"/><path d="M11.500 13.500L19.500 5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  pin: '<path d="M12 21s-6.500-5.800-6.500-11.200a6.500 6.500 0 0 1 13 0C18.500 15.200 12 21 12 21z"/><circle cx="12" cy="9.800" r="2.300"/>',
  more: '<circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3L9.5 5h5l1.7 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
  video: '<rect x="3.500" y="6.500" width="12" height="11" rx="2.500"/><path d="M15.500 10.500l5-3v9l-5-3z"/>',
  videooff: '<rect x="3.500" y="6.500" width="12" height="11" rx="2.500"/><path d="M15.500 10.500l5-3v9l-5-3zM4 4l16 16"/>',
  tv: '<rect x="3.5" y="5" width="17" height="12" rx="2"/><path d="M8 20h8M12 17v3"/>',
  phone: '<path d="M6.500 4.500h3l1.500 4-2 1.500a11 11 0 0 0 5 5l1.500-2 4 1.500v3a2 2 0 0 1-2 2A14 14 0 0 1 4.500 6.500a2 2 0 0 1 2-2z"/>',
  mic: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500v3"/>',
  micoff: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500v3M4 4l16 16"/>',
  live: '<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5 5.5a9.5 9.5 0 0 0 0 13M19 5.5a9.5 9.5 0 0 1 0 13"/>',
  shuffle: '<path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.7 0 2.8-1.2 3.7-2.7M13.3 9.7C14.200 8.200 15.300 7 17 7h3M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>',
  sound: '<path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 7a7 7 0 0 1 0 10"/>',
  image: '<rect x="4" y="4.5" width="16" height="15" rx="3"/><circle cx="9" cy="9.5" r="1.6"/><path d="M20 15.5l-4.5-4.5L6 19.5"/>',
  smile: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14a4.500 4.500 0 0 0 7 0M9 9.500v.500M15 9.500v.500"/>',
  sticker: '<path d="M14 20H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6z"/><path d="M14 20v-3a3 3 0 0 1 3-3h3"/>',
  music: '<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',
  type: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  crop: '<path d="M7 3v14h14M3 7h14v14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  timer: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4M9.500 3h5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  download: '<path d="M12 4.500v11M7.500 11l4.500 4.500L16.500 11"/><path d="M5 19.500h14"/>',
  upload: '<path d="M12 15.5V4.5M7.5 9L12 4.5 16.5 9"/><path d="M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1-1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4L6 18M18 18l-1.6-1.6M7.6 7.6L6 6"/>',
  apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="2.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2.2"/>',
  theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  edit: '<path d="M5 19l1-4L15.5 5.5a2 2 0 0 1 3 3L9 18z"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12.500h8L17 7"/>',
  eye: '<path d="M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/>',
  flag: '<path d="M6 20.5V4.5M6 5h11l-2.5 4L17 13H6"/>',
  block: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>',
  shield: '<path d="M12 3.5l7 2.8v5c0 4.4-3 7.8-7 9.2-4-1.4-7-4.8-7-9.2v-5z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  doc: '<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z"/><path d="M14 3.5V8h4"/>',
  card: '<rect x="3.500" y="5.500" width="17" height="13" rx="3"/><path d="M3.500 10h17M7 14.500h4"/>',
  barcode: '<path d="M4 6v12M7 6v12M9.500 6v12M13 6v12M15 6v12M18 6v12M20 6v12"/>',
  pix: '<path d="M12 3.8l3.4 3.4-3.4 3.4-3.4-3.4zM12 13.4l3.4 3.4-3.4 3.4-3.4-3.4zM3.8 12l3.4-3.4 3.4 3.4-3.4 3.4zM13.4 12l3.4-3.4 3.4 3.4-3.4 3.4z"/>',
  wallet: '<path d="M4.5 7.5A2.5 2.5 0 0 1 7 5h10.5v3"/><rect x="4.5" y="8" width="15" height="11" rx="2.5"/><circle cx="15.5" cy="13.5" r="1.2" fill="currentColor"/>',
  chart: '<path d="M4.5 19.5h15"/><path d="M7 16v-4M12 16V7.5M17 16v-6.5"/>',
  tag: '<path d="M4.5 12.3V5.5a1 1 0 0 1 1-1h6.8l7.2 7.2a1.4 1.4 0 0 1 0 2l-6 6a1.4 1.4 0 0 1-2 0z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
  mega: '<path d="M4 10v4a1 1 0 0 0 1 1h2l8 4V5L7 9H5a1 1 0 0 0-1 1zM18 9.500a3.500 3.500 0 0 1 0 5"/>',
  mail: '<rect x="4" y="6" width="16" height="12" rx="2.5"/><path d="M4.5 7.5l7.5 5.5 7.5-5.5"/>',
  out: '<path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  drag: '<path d="M5 9h14M5 15h14"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17"/>',
  skip: '<path d="M6 6l8 6-8 6zM17.500 6v12"/>',
  award: '<circle cx="12" cy="9" r="5.500"/><path d="M8.500 13.500L7 21l5-2.500 5 2.500-1.500-7.500"/>',
  star: '<path d="M12 4l2.400 5 5.400.700-4 3.700 1.100 5.300-4.900-2.700-4.900 2.700 1.100-5.300-4-3.700 5.400-.700z"/>',
};
const ico = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* navegação: go('ep03f02') · toast('Salvo') */
const go = (f) => (f ? ` data-go="${f}"` : '');
const toast = (t) => ` data-toast="${esc(t)}"`;

/* marca (SVG oficiais) · ASSET = caminho até esta pasta (a versão web usa '../') */
const A = window.ASSET || '';
const brand = (n, cls = '', alt = 'clozzy') => `<img class="${cls}" src="${A}brand/${n}.svg" alt="${alt}">`;
const star = (cls = '') => brand('close-estrela', 'cstar ' + cls, 'close');
const sealClose = (t = 'CLOSE') => `<span class="seal">${star()}${t}</span>`;

/* fotos */
const ph = (f, cls = '', pos = '') => `<img class="ph ${cls}" src="${A}img/${f}.jpg" alt="" loading="lazy"${pos ? ` style="object-position:${pos}"` : ''}>`;
const PEOPLE = {
  lara: ['Lara Mendes', 'lara', 'ringlight-sorriso'],
  duda: ['Duda Prado', 'duda', 'neon-selfie'],
  bia: ['Ana Júlia', 'anajulia', 'ringlight-neon'],
  mel: ['Mel Costa', 'mel', 'make-sorriso'],
  ju: ['Ju Reis', 'ju', 'espelho-ruiva'],
  nina: ['Nina Sol', 'nina', 'selfie-perto'],
  tati: ['Tati Lima', 'tati', 'selfie-chapeu'],
  voce: ['Rafa', 'rafa', 'selfie-sueter'],
};
/* anel: '' · 'story' (cinza) · 'close' (verde) */
const av = (k, size = 44, ring = '') => `<span class="av ${ring ? 'ring ' + ring : ''}" style="--s:${size}px">${ph(PEOPLE[k][2])}</span>`;

/* presença: quem está online agora */
const ONLINE = new Set(['duda', 'lara', 'bia', 'tati']);
const isOn = (k) => (ONLINE.has(k) ? 1 : 0);
const status = (k) => (isOn(k) ? 'online' : 'offline');
const dot = (k) => `<i class="pdot ${status(k)}" aria-hidden="true"></i>`;
const avp = (k, size = 44, ring = '') => `<span class="avp">${av(k, size, ring)}<i class="pdot ${status(k)}" role="img" aria-label="${status(k)}"></i></span>`;
/* controles */
const btn = (t, attrs = '', v = '', i = '') => `<button class="btn ${v}"${attrs}>${i ? ico(i) : ''}<span>${t}</span></button>`;
const ib = (i, label, attrs = '', v = '') => `<button class="ib ${v}" aria-label="${label}"${attrs}>${ico(i)}</button>`;
const back = (i = 'back') => ib(i, i === 'x' ? 'Fechar' : 'Voltar', ' data-back');
const head = (title, o = {}) => `<header class="top">${o.noback ? '' : o.backTo ? ib('back', 'Voltar', go(o.backTo)) : back(o.close ? 'x' : 'back')}${o.av ? `<button class="who"${go(o.to || 'ep15f01')}>${av(o.av, 36)}<span><b>${title}</b>${o.sub ? `<small>${o.sub}</small>` : ''}</span></button>` : `<h1${o.noback ? ' class="big"' : ''}>${title}</h1>`}${o.right || ''}</header>`;
const brandTop = (right = '', studio = false) => `<header class="top brand">${brand(studio ? 'logo-estrela-criadora-no-preto-transparente' : 'logo-estrela-preto-transparente', 'logo')}${studio ? '<span class="pill-creator">CRIADORA</span>' : ''}<span class="sp"></span>${right}</header>`;
const body = (inner, cls = '') => `<div class="body ${cls}">${inner}</div>`;
const dock = (inner) => `<div class="dock">${inner}</div>`;
const TABS = [['Random Call', 'shuffle', 'ep02f02'], ['Random Like', 'heart', 'ep04f01'], ['Shorts', 'shorts', 'ep19f01'], ['Lives', 'live', 'ep33f01'], ['Explorar', 'compass', 'ep20f01'], ['Criar', 'plus', 'pubf01'], ['Bate-papo', 'rooms', 'ep14f01'], ['Direct', 'chat', 'ep03f01'], ['Notificações', 'bell', 'ep05f01'], ['Configurações', 'user', 'ep01f02']];
/* EP01 e EP02: o menu completo, como o wireframe desses épicos (com Feed, sem Bate-papo) */
const MENU_ENTRADA = [['Random Call', 'shuffle', 'ep02f02'], ['Random Like', 'heart', 'ep04f01'], ['Feed', 'feed', 'ep16f01'], ['Shorts', 'shorts', 'ep19f01'], ['Lives', 'live', 'ep33f01'], ['Explorar', 'compass', 'ep20f01'], ['Criar', 'plus', 'pubf01'], ['Direct', 'chat', 'ep03f01'], ['Configurações', 'user', 'ep01f02']];
const tabs = (on, items = TABS) => `<nav class="tabs">${items.map(([t, i, f]) => `<button class="${t === on ? 'on' : ''}${t === 'Criar' ? ' mk' : ''}" aria-label="${t}"${go(f)}>${ico(i)}${t === 'Criar' ? '' : `<span>${t}</span>`}${t === 'Direct' && on !== 'Direct' ? '<i class="unread"></i>' : ''}</button>`).join('')}</nav>`;

/* chips: items = ['a','b'] ou [['a','ep01f01'],…] */
const chips = (items, on = 0, cls = '') => `<div class="chips ${cls}">${items.map((c, i) => { const [t, f] = Array.isArray(c) ? c : [c]; return `<button class="chip${i === on ? ' on' : ''}" data-pick${go(f)}>${t}</button>`; }).join('')}</div>`;
const sw = (on) => `<span class="sw${on ? ' on' : ''}" role="switch" aria-checked="${!!on}"><i></i></span>`;
const check = (on) => `<span class="cb${on ? ' on' : ''}">${ico('check')}</span>`;
const radio = (on) => `<span class="rd${on ? ' on' : ''}"></span>`;

/* linha de lista */
const row = (o) => {
  const lead = o.av ? (o.presence ? avp : av)(o.av, o.size || 44, o.ring) : o.i ? `<span class="lead">${ico(o.i)}</span>` : o.img ? `<span class="thumb">${ph(o.img)}</span>` : o.lead || '';
  const right = o.sw !== undefined ? sw(o.sw) : o.cb !== undefined ? check(o.cb) : o.rd !== undefined ? radio(o.rd) : o.right !== undefined ? o.right : ico('chev', 'chv');
  const attrs = (o.sw !== undefined || o.cb !== undefined ? ' data-toggle' : '') + (o.rd !== undefined ? ' data-radio' : '') + go(o.go) + (o.toast ? toast(o.toast) : '');
  return `<div class="row ${o.cls || ''}"${o.presence ? ` data-on="${isOn(o.av)}"` : ''}${attrs} role="button" tabindex="0">${lead}<span class="tx"><b>${o.t}</b>${o.s ? `<small>${o.s}</small>` : ''}</span>${right}</div>`;
};
const list = (rows) => `<div class="list">${rows.map(row).join('')}</div>`;
const mini = (t, attrs = '', v = '') => `<button class="mini ${v}"${attrs}>${t}</button>`;

/* formulário */
const field = (label, value = '', ph_ = '', right = '') => `<label class="field"><span>${label}</span><div class="inp"><input value="${esc(value)}" placeholder="${esc(ph_)}">${right}</div></label>`;
const area = (label, value = '', ph_ = '') => `<label class="field"><span>${label}</span><div class="inp ta"><textarea placeholder="${esc(ph_)}">${esc(value)}</textarea></div></label>`;
const note = (i, t, v = '') => `<p class="note ${v}">${ico(i)}<span>${t}</span></p>`;
const hint = (t) => `<p class="hint">${t}</p>`;
const steps = (n, of = 4) => `<div class="steps" aria-label="passo ${n} de ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
const title = (t, s = '') => `<div class="lede"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`;
const card = (inner, cls = '') => `<div class="card ${cls}">${inner}</div>`;
const stats = (items) => `<div class="stats n${items.length}">${items.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>`;
const grid = (cells, cls = 'g3') => `<div class="grid ${cls}">${cells.join('')}</div>`;
const tile = (f, o = {}) => `<button class="tile ${o.cls || ''}${o.sel ? ' sel' : ''}${o.lock ? ' locked' : ''}"${o.pick ? ' data-multi' : ''}${go(o.go)}>${ph(f, '', o.pos)}${o.lock ? star('c') : ''}${o.video ? `<span class="vd">${ico('play')}${o.video}</span>` : ''}${o.pick || o.sel ? `<span class="tick">${ico('check')}</span>` : ''}${o.label ? `<span class="lb">${o.label}</span>` : ''}</button>`;

/* conversa */
const msg = (t, me, cls = '') => `<div class="msg ${me ? 'me' : 'them'} ${cls}">${t}</div>`;
const day = (t) => `<div class="day">${t}</div>`;
const thread = (inner) => `<div class="thread">${inner}</div>`;
const composer = (o = {}) => `<div class="composer">${ib('plus', 'Anexar', go(o.plus || 'ep06f02'), 'solid')}<div class="inp pill"><input placeholder="${o.ph || 'mensagem'}" value="${o.val || ''}">${o.timer ? ico('timer', 'on') : ''}${ib('smile', 'Emoji', go('ep09f01'), 'sm')}${ib('mic', 'Áudio', go('ep08f01'), 'sm')}</div>${ib('send', 'Enviar', o.send ? go(o.send) : toast('Mensagem enviada'), 'primary')}</div>`;
/* duração da chamada: corre sozinha; Pular zera e Stop pausa (os dois só na web) */
let callSecs = 42;
const callClock = () => `${String(Math.floor(callSecs / 60)).padStart(2, '0')}:${String(callSecs % 60).padStart(2, '0')}`;
const paintClock = () => document.querySelectorAll('[data-calltime]').forEach((n) => { n.textContent = callClock(); });
setInterval(() => { if (!document.querySelector('#live [data-call-stop].paused')) callSecs += 1; paintClock(); }, 1000);
document.addEventListener('click', (e) => { const b = e.target.closest('.callbar .btn,[data-call-next]'); if (b && b.textContent.trim().toLowerCase() === 'pular') { callSecs = 0; setTimeout(paintClock); } }, true);

/* card de quem está na chamada, em cima da conversa */
const CITY = { bia: 'Curitiba', voce: 'Curitiba' };

/* seu nome: editável onde aparecer; vale em todas as telas e fica salvo */
const myName = {
  get() { try { return localStorage.getItem('cz-hifi-nome') || ''; } catch (e) { return this.v || ''; } },
  set(v) { this.v = v; try { localStorage.setItem('cz-hifi-nome', v); } catch (e) { /* sem armazenamento */ } },
};
const nameInput = (cls = '') => `<input class="${cls}" data-myname value="" placeholder="Sem nome" maxlength="30" autocomplete="off" aria-label="Seu nome">`;
document.addEventListener('input', (e) => {
  if (!e.target.matches('[data-myname]')) return;
  myName.set(e.target.value);
  document.querySelectorAll('[data-myname]').forEach((n) => { n.setAttribute('value', e.target.value); if (n !== e.target) n.value = e.target.value; });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-myname]')) e.target.blur(); });
const peerCard = (k, extra = '') => `<div class="peer"><button class="who"${go('ep15f01')}>${av(k, 44)}<span><b>${PEOPLE[k][0]}</b><small>${CITY[k] ? `<span class="loc">${ico('pin')}${CITY[k]}</span>` : ''}</small></span></button>${extra}${mini('Seguir', toast(`Você segue @${PEOPLE[k][1]}`), 'primary follow')}</div>`;
const chatHead = (k, o = {}) => head(PEOPLE[k][0], { av: k, sub: o.sub || dot(k) + status(k), right: o.right !== undefined ? o.right : ib('phone', 'Ligar', go('ep13f01')) + ib('video', 'Videochamada', go('ep12f01')) + ib('more', 'Mais', go('ep26f01')) });

/* mídia em tela cheia (shorts, stories, chamada) */
const full = (f, inner = '', o = {}) => `<div class="full ${o.cls || ''}">${ph(f, 'bg', o.pos)}<div class="over">${inner}</div></div>`;
const side = (items) => `<div class="side">${items.map(([i, n, f, on]) => `<button class="${on ? 'on' : ''}" data-like="${i === 'heart' || i === 'save' ? 1 : ''}"${go(f)} aria-label="${i}">${ico(i)}<span>${n}</span></button>`).join('')}</div>`;
const tagPerson = (k, s, f = 'ep15f01') => `<button class="tag"${go(f)}>${av(k, 36)}<span><b>@${PEOPLE[k][1]}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
const waves = (n = 28, played = 0) => `<span class="waves">${Array.from({ length: n }, (_, i) => `<i style="height:${6 + ((i * 7 + 3) % 11) * 2}px" class="${i < played ? 'on' : ''}"></i>`).join('')}</span>`;
const sheet = (bg, inner, o = {}) => `<div class="full sheeted">${ph(bg, 'bg' + (o.blur ? ' blur' : ''), o.pos)}<button class="shade" data-back aria-label="Fechar"></button>${o.top || ''}<div class="sheet"><i class="grab"></i>${inner}</div></div>`;
const modal = (i, t, s, actions) => `<div class="modal"><span class="medal">${ico(i)}</span><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}<div class="acts">${actions}</div></div>`;
const price = (v, per = '') => `<div class="price">${v}${per ? `<small>${per}</small>` : ''}</div>`;
const benefits = (items) => `<ul class="benef">${items.map((t) => `<li>${star()}${t}</li>`).join('')}</ul>`;

/* QR ilustrativo (determinístico) */
const qr = (seed = 7) => {
  const N = 25; let s = seed, r = '';
  const finder = (x, y) => `<path d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z"/>`;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    s = (s * 48271) % 2147483647;
    const f = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
    if (!f && s % 100 < 47) r += `M${x} ${y}h1v1h-1z`;
  }
  return `<div class="qr"><svg viewBox="0 0 ${N} ${N}" aria-label="QR code"><path d="${r}"/><g fill-rule="evenodd">${finder(0, 0)}${finder(18, 0)}${finder(0, 18)}</g></svg></div>`;
};
