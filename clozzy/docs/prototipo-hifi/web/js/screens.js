/* telas próprias da web e as que mudaram no wireframe (EP02, Publicar foto, vídeo no feed, EP33, EP34) */
'use strict';
{ /* bloco: os nomes daqui não colidem com os da outra versão */

/* troca um trecho de uma tela herdada; avisa se o trecho sumir */
const patch = (id, a, b) => {
  if (!SCREENS[id] || !SCREENS[id].html.includes(a)) { console.error('patch sem alvo', id, a); return; }
  SCREENS[id].html = SCREENS[id].html.replace(a, () => b);
};
const addRows = (id, rows, first) => {
  if (first) return patch(id, '<div class="list">', '<div class="list">' + rows.map(row).join(''));
  const html = SCREENS[id].html, tag = /<(\/?)div\b[^>]*>/g;
  tag.lastIndex = html.indexOf('<div class="list">');
  for (let depth = 0, m; (m = tag.exec(html));) {
    depth += m[1] ? -1 : 1;
    if (!depth) { SCREENS[id].html = html.slice(0, m.index) + rows.map(row).join('') + html.slice(m.index); return; }
  }
  console.error('lista sem fim', id);
};

/* ================= EP02 · menu · stage (remoto cheio + você em PiP arrastável) · chat ao lado ================= */
/* ep02f01: só o preto com a caixa de permissão (sem PiP e sem barra); chat apagado até liberar */
Object.keys(CALLS).forEach((id) => {
  const c = CALLS[id], entry = id === 'ep02f01';
  def(id, `
  <section class="rvcall" aria-label="Vídeos">
    ${callVideo(entry)}
    ${callAccount}
    ${entry ? '' : modeSwitch + callBar(c.next, 'sec')}
  </section>
  <section class="rvchat${entry ? ' dim' : ''}" aria-label="Chat"${entry ? ' inert' : ''}>
    ${peerCard('bia')}
    ${entry ? '' : '<span class="pclock"><em class="rdot"></em><time data-calltime>00:42</time></span>'}
    ${body(`${c.msgs ? thread(c.msgs) : ''}<p class="hint">${c.note}</p>`, 'chat')}
    ${c.input}
  </section>
  ${entry ? '' : reportModal()}`);
});

/* ================= publicar foto ================= */
const PHOTOS = ['amigas-cafe', 'make-sorriso', 'danca-tripe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'espelho-casaco', 'make-mesa', 'selfie-sueter', 'selfie-perto'];
const kind = (video) => chips(video ? [['Foto', 'pubf01'], ['Vídeo']] : [['Foto'], ['Vídeo', 'ep16f02']], video ? 1 : 0, 'seg kind');

def('pubf01', pick('Nova foto', 1, kind(false) + sources([['image', 'Galeria'], ['camera', 'Câmera']]) + grid(PHOTOS.map((f, i) => tile(f, { pick: true, sel: i === 0 })), 'g3 tight'), 'pubf02'));
patch('pubf02', '<h1>Editar</h1>', '<h1>Editar foto</h1>');
patch('pubf04', '<h1>Revisar</h1>', '<h1>Revisar foto</h1>');
patch('pubf04', '<span>Publicar</span>', '<span>Publicar foto</span>');

/* ================= publicar vídeo no feed ================= */
const CLIPS = ['vlog-tripe', 'danca-tripe', 'danca-janela', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'tripe-arara', 'amigas-video', 'ringlight-neon', 'amigas-cafe'];
const wideVideo = (f, inner = '') => `<div class="preview">${ph(f, '', '50% 25%')}${inner}</div>`;

def('ep16f02', pick('Novo vídeo', 1, kind(true) + sources([['image', 'Galeria'], ['camera', 'Gravar']]) + grid(CLIPS.map((f, i) => tile(f, { pick: true, sel: i === 0, video: ['0:42', '0:15', '1:02', '0:31'][i % 4] })), 'g3 tight'), 'ep16f03'));
def('ep16f03', pick('Editar vídeo', 2, wideVideo('vlog-tripe', `<span class="playbig">${ico('play')}</span>`) + chips(['Corte', 'Capa', 'Áudio'], 0, 'center') + `<div class="trim">${Array.from({ length: 8 }, () => ph('vlog-tripe')).join('')}<span class="win"></span></div><div class="trim-t"><span>0:00</span><b>32 s</b><span>0:42</span></div>`, 'ep16f04'));
def('ep16f04', pick('Legenda', 3, `<div class="capt"><span class="thumb lg">${ph('vlog-tripe')}</span><textarea placeholder="escreva uma legenda…">bastidor do vídeo de sábado</textarea></div>${list([{ i: 'users', t: 'Marcar pessoas', right: '<span class="meta">@anajulia</span>' }, { i: 'tag', t: 'Tags', right: '<span class="meta">#bastidor</span>' }, { i: 'globe', t: 'Quem vê', right: '<span class="meta">Público</span>' }])}`, 'ep16f05'));
def('ep16f05', pick('Revisar vídeo', 4, `${wideVideo('vlog-tripe', `<span class="playbig">${ico('play')}</span><span class="vd">${ico('play')}0:32</span>`)}<p class="caption"><b>voce</b> bastidor do vídeo de sábado <span>#bastidor</span></p>${note('shield', 'Na área pública só entra conteúdo livre.')}`, 'ep16f01', { dock: btn('Publicar vídeo', go('ep16f01') + toast('Vídeo publicado'), 'primary') }));

/* ================= cabeçalhos e menus que dependem da web ================= */
/* estados do feed sem menu lateral ganham volta */
['ep16f06'].forEach((id) => { SCREENS[id].html = head('Feed') + SCREENS[id].html; });

/* chamada em paisagem */
def('ep12f01', full('neon-selfie', `
  <div class="call-top">${ib('back', 'Voltar', ' data-back', 'on-photo')}<span class="plate sm"><i class="livedot"></i>Duda · 00:42</span></div>
  <div class="selfview">${ph('selfie-sueter')}</div>
  <p class="plate consent">${ico('shield')}Vídeo com o consentimento dos dois. Gravar não é permitido.</p>
  <div class="calls">${callBtn('micoff', 'mudo')}${callBtn('phone', 'encerrar', 'ep03f02', 'end')}${callBtn('videooff', 'câmera')}</div>`, { pos: '50% 25%', cls: 'wide' }), 'photo');

/* permissão de notificação é a do navegador */
def('ep05f12', `<div class="desk">
  <div class="osdialog" role="dialog"><h2>clozzy.app quer enviar notificações</h2><p>Mensagens, pedidos e pagamentos. Você escolhe quais.</p><div class="two">${btn('Bloquear', ' data-back', 'sec')}${btn('Permitir', go('ep05f11'), 'primary')}</div></div>
  <div class="aviso">${medal('bell')}<h2>Avisos no computador</h2><p>A prévia não mostra preço nem mídia.</p></div>
  <div class="push">${brand('app-icon-pink-deep', 'appic', '')}<div><b>Clozzy</b><small>tem recado novo pra você 👀</small></div><em>agora</em></div></div>`);

/* ================= EP03 · Direct em três colunas (a lista de conversas é a coluna do meio) ================= */
SCREENS.ep03f01 = { ...SCREENS.ep03f02 };
def('ep03f07', body(`${medal('mail')}<h1>Selecione uma solicitação</h1><p>Gente que você ainda não conhece. Você decide quem entra.</p>`, 'center'));

/* ================= EP33 · lives ================= */
PEOPLE.marina = ['Marina Alves', 'marina', 'ringlight-neon'];
const liveCard = (f, name, t, n) => `<button class="pcard"${go('ep33f02')}>${ph(f, '', '50% 25%')}<span class="onair"><i></i>ao vivo · ${n}</span><span class="plate"><b>${name}</b><small>${t}</small></span></button>`;
def('ep33f01', head('Lives', { noback: true, right: ib('video', 'Iniciar live', go('ep33f04')) }) + body(`
  ${chips(['Ao vivo', 'Próximas'])}
  <div class="pgrid lives">${liveCard('ringlight-neon', '@marina', 'make e conversa', '1,2 mil')}${liveCard('ringlight-sorriso', '@lara', 'me arrumando', '842')}${liveCard('danca-janela', '@anajulia', 'ensaio aberto', '310')}${liveCard('amigas-video', '@duda', 'papo com as meninas', '128')}</div>
  <p class="hint">Entre e saia quando quiser. Não precisa de cadastro.</p>`) + tabs('Shorts'));

const said2 = (k, t) => `<p class="lmsg"><b>@${k}</b> ${t}</p>`;
def('ep33f02', full('ringlight-neon', `
  <div class="line">${`<button class="tag"${go('ep33f03')}>${av('marina', 36)}<span><b>@marina</b><small>1,2 mil assistindo</small></span></button>`}<span class="onair"><i></i>ao vivo</span><span class="sp"></span>${ib('x', 'Sair da live', go('ep33f06'), 'on-photo')}</div>
  <div class="lchat">${said2('bia', 'oi oi 👋')}${said2('duda', 'que luz linda')}${said2('ju', '🔥🔥')}${said2('tati', 'qual é o batom?')}</div>
  <div class="composer on-photo"><div class="inp pill"><input placeholder="comentar…"></div>${ib('send', 'Enviar', toast('Comentário enviado'), 'primary')}<button class="ib on-photo" data-like="1" aria-label="Curtir">${ico('heart')}</button></div>`), 'photo');

def('ep33f03', head('Ao vivo') + body(`
  <div class="req-head">${av('marina', 120, 'story')}<h2>@marina</h2><p><span class="onair"><i></i>ao vivo agora</span></p></div>
  ${stats([['1,2 mil', 'assistindo'], ['8,4 mil', 'seguem']])}
  <div class="two">${btn('Seguir', toast('Você está seguindo @marina'), 'primary')}${btn('Ver perfil', go('ep15f01'), 'sec', 'user')}</div>`) + dock(btn('Voltar à live', go('ep33f02'), 'ghost', 'play')));

def('ep33f04', head('Nova live', { close: true }) + body(`
  <div class="cam">${ph('ringlight-sorriso', '', '50% 25%')}<span class="plate sm">${ico('camera')}prévia da câmera</span></div>
  ${field('Título da live', 'me arrumando pra sair', 'sobre o que é?')}
  <h3>Quem assiste</h3>${chips(['Público', 'Close'])}
  ${hint('Na área pública só entra conteúdo livre.')}`) + dock(btn('Ir ao ar', go('ep33f05'), 'primary', 'video')), 'creator');

def('ep33f05', full('ringlight-sorriso', `
  <div class="line"><span class="onair"><i></i>ao vivo</span><span class="plate sm">${ico('eye')}842 assistindo</span><span class="sp"></span>${btn('Encerrar', go('ep33f06'), 'primary sm')}</div>
  <div class="lchat">${said2('bia', 'chegueiii')}${said2('duda', 'top demais')}${said2('mel', '❤️')}</div>
  <div class="live-acts">${btn('Moderação', go('ep26f01'), 'sec', 'shield')}${btn('Convidar', toast('Link da live copiado'), 'sec', 'plus')}</div>`, { cls: 'wide', pos: '50% 25%' }), 'photo');

def('ep33f06', body(`
  ${av('marina', 120, 'story')}<h1>Live encerrada</h1><p>@marina · 42 min</p>`, 'center') + dock(btn('Ver perfil', go('ep15f01'), 'primary') + btn('Assistir replay', toast('Abrindo o replay'), 'sec', 'play') + btn('Voltar às lives', go('ep33f01'), 'ghost')));

/* ================= EP34 · limitar por região ================= */
def('ep34f01', body(`
  ${medal('globe')}<h1>Conferindo sua região</h1><p>O país vem da sua conexão e vale para esta visita.</p>
  ${card(`<div class="kv"><span>país</span><b>🇧🇷 Brasil</b></div>`)}`, 'center') + dock(btn('Continuar', go('ep34f03'), 'primary') + btn('Ver aviso de bloqueio', go('ep34f02'), 'text')));

def('ep34f02', body(`${medal('block')}<h1>Indisponível<br>por aqui</h1><p>Este conteúdo não está disponível na sua região (Brasil).</p>`, 'center') + dock(btn('Voltar', go('ep34f03'), 'primary')));

def('ep34f03', head('Shorts', { noback: true }) + body(`
  ${note('globe', 'Você vê só quem está liberado no Brasil.')}
  <div class="grid g4">${['danca-tripe', 'danca-janela', 'vlog-tripe', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'ringlight-neon', 'selfie-perto'].map((f) => tile(f, { go: 'ep19f01', cls: 'story', video: '0:15' })).join('')}</div>`) + tabs('Shorts'));

def('ep34f04', head('Limitar por região') + body(`
  ${chips(['Permitir', 'Bloquear'], 0, 'seg')}
  <label class="search">${ico('search')}<input placeholder="buscar país"></label>
  ${list([{ t: '🇧🇷 Brasil', sw: true }, { t: '🇵🇹 Portugal', sw: true }, { t: '🇺🇸 Estados Unidos', sw: false }, { t: '🇦🇷 Argentina', sw: false }])}
  ${hint('Vale para perfil, shorts, lives e close.')}`) + dock(btn('Salvar', go('ep27f09') + toast('Regiões salvas'), 'primary')), 'creator');

def('ep34f05', head('Close · regiões') + body(`
  ${note('globe', 'O close usa a mesma lista de países do seu perfil.')}
  ${list([{ t: 'Só países liberados', s: 'Brasil e Portugal', sw: true }])}
  ${hint('Fora dessa lista, a compra e o Pix ficam bloqueados.')}`) + dock(btn('Editar lista', go('ep34f04'), 'primary', 'edit') + btn('Salvar', go('ep22f09') + toast('Regiões do close salvas'), 'ghost')), 'creator');

/* ================= atalhos até as telas novas ================= */
addRows('ep25f01', [{ i: 'globe', t: 'Sua região', s: 'o que está disponível onde você está', go: 'ep34f01' }]);
addRows('ep27f09', [{ i: 'globe', t: 'Limitar por região', go: 'ep34f04' }]);
addRows('ep27f01', [{ i: 'video', t: 'Entrar ao vivo', go: 'ep33f04' }], true);
addRows('ep22f09', [{ i: 'globe', t: 'Regiões do close', go: 'ep34f05' }]);
}
