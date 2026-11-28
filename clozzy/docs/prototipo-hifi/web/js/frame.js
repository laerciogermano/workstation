/* moldura de navegador: barra do endereço, menu lateral só nas telas que o wireframe web marca, coluna central */
'use strict';

const URLS = { F54: 'clozzy.app/@lara', F55: 'clozzy.app/@mel', F57: 'clozzy.app/@lara', F103: 'clozzy.app/@duda', F137: 'clozzy.app/l/lara', F152: 'clozzy.app/r/voce/lara-close', F160: 'clozzy.app/live/marina', F161: 'clozzy.app/live/marina' };
const MENU = [['Random Call', 'shuffle', 'F06'], ['Random Like', 'heart', 'F17'], ['Shorts', 'shorts', 'F83'], ['Lives', 'live', 'F159'], ['Explorar', 'compass', 'F91'], ['Criar', 'plus', 'F63'], ['Bate-papo', 'rooms', 'F51'], ['Direct', 'chat', 'F09'], ['Conta', 'user', 'F02']];

/* Direct: tela → conversa (ou solicitação) aberta, marcada na lista */
const OPEN = { F09: 'duda', F11: 'duda', F12: 'duda', F13: 'duda', F14: 'tati', F15: 'tati', F16: '', F32: 'duda', F33: 'duda', F34: 'mel', F35: 'duda', F36: 'duda', F37: 'mel', F38: 'bia', F39: 'bia', F40: 'duda', F41: 'duda', F42: 'duda', F43: 'duda', F44: 'duda', F45: 'duda', F46: 'duda' };
const CONVOS = [['duda', 'danço! de onde você surgiu? 👀', 'agora', 'F11'], ['lara', 'te mandei no privado', '12 min', 'F11'], ['bia', 'Áudio · 0:12', '1 h', 'F39'], ['mel', 'Foto temporária', 'ontem', 'F34'], ['ju', 'combinado então', 'ontem', 'F11'], ['nina', 'você: kkkk verdade', 'seg', 'F11']];
const REQS = [['tati', 'oi! vi seu comentário', 'agora'], ['nina', 'você é de Curitiba?', '1 h'], ['ju', 'amei o vídeo de ontem', '3 h']];

function inbox(id) {
  const open = OPEN[id];
  const item = (k, s, h, to) => row({ av: k, size: 46, t: PEOPLE[k][0], s, right: `<span class="meta">${h}</span>`, go: to, cls: k === open ? 'on' : '' });
  if (id === 'F14' || id === 'F16') {
    const req = ([k, s, h]) => (id === 'F14' ? item(k, s, h, 'F14') : `<div class="req"${go('F14')} role="button" tabindex="0">${av(k, 46)}<span class="tx"><b>${PEOPLE[k][0]}</b><small>${s}</small></span>${mini('Aceitar', go('F15'), 'primary')}${ib('x', 'Recusar', toast('Solicitação recusada'), 'sm')}</div>`);
    return `<aside class="inbox" aria-label="Solicitações"><header>${ib('back', 'Voltar ao Direct', go('F09'))}<h2>Solicitações</h2></header><div class="list">${REQS.map(req).join('')}</div></aside>`;
  }
  const items = open === 'tati' ? [['tati', 'oi Tati! aceitei, conta mais', 'agora', 'F15'], ...CONVOS] : CONVOS;
  return `<aside class="inbox" aria-label="Últimas conversas"><header><h2>Direct</h2>${ib('users', 'Salas', go('F51'))}${ib('edit', 'Nova conversa', go('F92'))}</header><button class="request"${go('F16')}><span>${ico('mail')}Solicitações</span><b>2</b></button><div class="list">${items.map(([k, s, h, to]) => item(k, s, h, to)).join('')}</div></aside>`;
}

const rail = (on) => `<nav class="rail" aria-label="Menu">${brand('logo-estrela-preto-transparente', 'logo')}${MENU.map(([t, i, f]) => {
  const mk = t === 'Criar';
  return `<button class="${t === on ? 'on' : ''}${mk ? ' mk' : ''}" aria-label="${t}"${go(f)}>${ico(i)}${mk ? '' : `<span>${t}</span>`}${t === 'Direct' && on !== 'Direct' ? '<i class="unread"></i>' : ''}</button>`;
}).join('')}</nav>`;

function frame(id, t) {
  const s = SCREENS[id];
  const on = RAIL[id];
  let inner = s ? s.html : `<div class="body center"><p>${id} sem tela</p></div>`;
  inner = inner.replace(/<nav class="tabs">.*?<\/nav>/s, ''); /* o menu do celular vira o menu lateral */
  /* com o logo no menu lateral, o cabeçalho de marca mostra o nome da área */
  if (on) inner = inner.replace(/(<header class="top brand">)<img class="logo"[^>]*>/, `$1<h1>${id === 'F62' ? 'Feed' : on}</h1>`);
  const direct = id in OPEN;
  const cls = s ? s.cls : '';
  /* no Direct só a coluna da mensagem escurece para a mídia; menu e lista seguem o tema */
  const html = brandFor((on ? rail(on) : '') + (direct ? inbox(id) : '') + `<div class="page">${inner}</div>`, direct ? cls.replace('photo', '') : cls, t);
  return `<div class="phone win" data-t="${t}"><div class="chrome" aria-hidden="true"><span class="dots"><i></i><i></i><i></i></span><span class="url">${ico('lock')}${URLS[id] || 'clozzy.app'}</span><span></span></div><div class="screen ${direct ? cls.replace('photo', '') : cls}${on ? ' has-rail' : ''}${direct ? ' has-inbox' : ''}" data-screen="${id}">${html}</div></div>`;
}

window.CFG = { frame, size: [1282, 802], min: .2, pad: 150, side: 40 };
