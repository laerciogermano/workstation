/* moldura de navegador: barra do endereço, menu lateral só nas telas que o wireframe web marca, coluna central */
'use strict';

const URLS = { ep15f01: 'clozzy.app/@lara', ep15f02: 'clozzy.app/@mel', ep15f04: 'clozzy.app/@lara', ep22f02: 'clozzy.app/@duda', ep28f01: 'clozzy.app/l/lara', ep30f07: 'clozzy.app/r/voce/lara-close', ep33f02: 'clozzy.app/live/marina', ep33f03: 'clozzy.app/live/marina' };
const MENU = [['Random Call', 'shuffle', 'ep02f02'], ['Random Like', 'heart', 'ep04f01'], ['Shorts', 'shorts', 'ep19f01'], ['Lives', 'live', 'ep33f01'], ['Explorar', 'compass', 'ep20f01'], ['Criar', 'plus', 'pubf01'], ['Bate-papo', 'rooms', 'ep14f01'], ['Direct', 'chat', 'ep03f01'], ['Notificações', 'bell', 'ep05f01'], ['Configurações', 'user', 'ep01f02']];

/* Direct: tela → conversa (ou solicitação) aberta, marcada na lista */
const OPEN = { ep03f01: 'duda', ep03f02: 'duda', ep03f03: 'duda', ep03f04: 'duda', ep03f05: 'tati', ep03f06: 'tati', ep03f07: '', ep06f01: 'duda', ep06f02: 'duda', ep06f03: 'mel', ep07f01: 'duda', ep07f02: 'duda', ep07f03: 'mel', ep08f01: 'bia', ep08f02: 'bia', ep09f01: 'duda', ep10f01: 'duda', ep11f01: 'duda', ep11f02: 'duda', ep11f03: 'duda', ep11f04: 'duda', ep11f05: 'duda' };
const CONVOS = [['duda', 'danço! de onde você surgiu? 👀', 'agora', 'ep03f02'], ['lara', 'te mandei no privado', '12 min', 'ep03f02'], ['bia', 'Áudio · 0:12', '1 h', 'ep08f02'], ['mel', 'Foto temporária', 'ontem', 'ep06f03'], ['ju', 'combinado então', 'ontem', 'ep03f02'], ['nina', 'você: kkkk verdade', 'seg', 'ep03f02']];
const REQS = [['tati', 'oi! vi seu comentário', 'agora'], ['nina', 'você é de Curitiba?', '1 h'], ['ju', 'amei o vídeo de ontem', '3 h']];

function inbox(id) {
  const open = OPEN[id];
  const item = (k, s, h, to) => row({ av: k, size: 46, t: PEOPLE[k][0], s, right: `<span class="meta">${h}</span>`, go: to, cls: k === open ? 'on' : '' });
  if (id === 'ep03f05' || id === 'ep03f07') {
    const req = ([k, s, h]) => (id === 'ep03f05' ? item(k, s, h, 'ep03f05') : `<div class="req"${go('ep03f05')} role="button" tabindex="0">${av(k, 46)}<span class="tx"><b>${PEOPLE[k][0]}</b><small>${s}</small></span>${mini('Aceitar', go('ep03f06'), 'primary')}${ib('x', 'Recusar', toast('Solicitação recusada'), 'sm')}</div>`);
    return `<aside class="inbox" aria-label="Solicitações"><header>${ib('back', 'Voltar ao Direct', go('ep03f01'))}<h2>Solicitações</h2></header><div class="list">${REQS.map(req).join('')}</div></aside>`;
  }
  const items = open === 'tati' ? [['tati', 'oi Tati! aceitei, conta mais', 'agora', 'ep03f06'], ...CONVOS] : CONVOS;
  return `<aside class="inbox" aria-label="Últimas conversas"><header><h2>Direct</h2>${ib('users', 'Salas', go('ep14f01'))}${ib('edit', 'Nova conversa', go('ep20f02'))}</header><button class="request"${go('ep03f07')}><span>${ico('mail')}Solicitações</span><b>2</b></button><div class="list">${items.map(([k, s, h, to]) => item(k, s, h, to)).join('')}</div></aside>`;
}

const rail = (on, items) => `<nav class="rail" aria-label="Menu">${brand('logo-estrela-preto-transparente', 'logo')}${items.map(([t, i, f]) => {
  const mk = t === 'Criar';
  return `<button class="${t === on ? 'on' : ''}${mk ? ' mk' : ''}" aria-label="${t}"${go(f)}>${ico(i)}${mk ? '' : `<span>${t}</span>`}${t === 'Direct' && on !== 'Direct' ? '<i class="unread"></i>' : ''}</button>`;
}).join('')}</nav>`;

function frame(id, t) {
  const s = SCREENS[id];
  const on = RAIL[id];
  let inner = s ? s.html : `<div class="body center"><p>${short(id)} sem tela</p></div>`;
  inner = inner.replace(/<nav class="tabs">.*?<\/nav>/s, ''); /* o menu do celular vira o menu lateral */
  /* com o logo no menu lateral, o cabeçalho de marca mostra o nome da área */
  if (on) inner = inner.replace(/(<header class="top brand">)<img class="logo"[^>]*>/, `$1<h1>${id === 'ep16f01' ? 'Feed' : on}</h1>`);
  const direct = id in OPEN;
  const menu = META[id].ep.id === 'EP02' ? MENU_ENTRADA : MENU;
  const cls = s ? s.cls : '';
  /* no Direct só a coluna da mensagem escurece para a mídia; menu e lista seguem o tema */
  /* RN-17: na chamada o menu fica oculto atrás dos três traços */
  const calls = id in CALLS;
  const side = on ? rail(on, menu) : '';
  const nav = calls ? `<details class="cmenu"><summary aria-label="abrir menu">${ico('menu')}</summary>${side}</details>` : side;
  const html = brandFor(nav + (direct ? inbox(id) : '') + `<div class="page">${inner}</div>`, direct ? cls.replace('photo', '') : cls, t);
  return `<div class="phone win" data-t="${t}"><div class="chrome" aria-hidden="true"><span class="dots"><i></i><i></i><i></i></span><span class="url">${ico('lock')}${URLS[id] || 'clozzy.app'}</span><span></span></div><div class="screen ${direct ? cls.replace('photo', '') : cls}${on && !calls ? ' has-rail' : ''}${direct ? ' has-inbox' : ''}" data-screen="${id}">${html}</div></div>`;
}

window.CFG = { frame, size: [1282, 802], min: .2, pad: 150, side: 40 };
