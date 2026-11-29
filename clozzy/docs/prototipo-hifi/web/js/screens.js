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
/* sem them = F188 (permissão): sem PiP “você” — câmera ainda não liberada */
const call3 = (title, them, msgs, note, next, o) => `
  <section class="rvcall" aria-label="Vídeos">
    <div class="rv"><div class="rv-a"${them ? '' : ' style="background:#000"'}>${them ? ph(them, '', '50% 30%') : ''}<span class="live">ao vivo</span><span class="nm handle">@bia</span></div>${them ? `<div class="rv-me" data-pip title="Arraste para mover">${ph('selfie-sueter', '', '50% 25%')}<span>você</span></div>` : ''}</div>
    <div class="callbar">${btn('Pular', go(next) + toast('Nova pessoa na chamada'), 'sec', 'skip')}${btn('Stop', ' data-call-stop', 'sec', 'x')}${btn('Denunciar', go('F19'), 'sec', 'flag')}</div>
  </section>
  <section class="rvchat" aria-label="Chat">
    ${head(title, { noback: true })}
    ${peerCard('bia')}
    ${body(`${msgs ? thread(msgs) : ''}<p class="hint">${note}</p>`, 'chat')}
    ${composer(o)}
  </section>`;

/* entrada: chamada montada (preto atrás do parceiro), caixa de permissão dentro do vídeo do parceiro; chat da direita apagado até liberar */
def('F188', call3('Random Call', null, '', 'as mensagens aparecem aqui depois de liberar', 'F06', { send: 'F08' })
  .replace('<span class="live">', permModal() + '<span class="live">')
  .replace('<section class="rvchat"', '<section class="rvchat dim"'));

def('F06', call3('Random Call', 'danca-janela', '', 'As mensagens ficam só nesta chamada.', 'F07', { send: 'F08' }));
def('F07', call3('@bia · random', 'danca-janela', msg('oi, tudo bem?', false) + msg('e aí! de onde você é?', true), 'O vídeo é ao vivo e não fica salvo na conversa.', 'F06', { send: 'F08' }));
def('F08', call3('@bia · random', 'danca-janela', msg('e aí 👋', false) + msg('puxa assunto: qual a última música que você ouviu?', false, 'tip'), 'O vídeo é ao vivo e não fica salvo na conversa.', 'F06', { val: 'e aí! tava ouvindo agora mesmo', send: 'F07' }));

/* ================= publicar foto ================= */
const PHOTOS = ['amigas-cafe', 'make-sorriso', 'danca-tripe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'espelho-casaco', 'make-mesa', 'selfie-sueter', 'selfie-perto'];
const kind = (video) => chips(video ? [['Foto', 'F63'], ['Vídeo']] : [['Foto'], ['Vídeo', 'F170']], video ? 1 : 0, 'seg kind');

def('F63', pick('Nova foto', 1, kind(false) + sources([['image', 'Galeria'], ['camera', 'Câmera']]) + grid(PHOTOS.map((f, i) => tile(f, { pick: true, sel: i === 0 })), 'g3 tight'), 'F64'));
patch('F64', '<h1>Editar</h1>', '<h1>Editar foto</h1>');
patch('F66', '<h1>Revisar</h1>', '<h1>Revisar foto</h1>');
patch('F66', '<span>Publicar</span>', '<span>Publicar foto</span>');

/* ================= publicar vídeo no feed ================= */
const CLIPS = ['vlog-tripe', 'danca-tripe', 'danca-janela', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'tripe-arara', 'amigas-video', 'ringlight-neon', 'amigas-cafe'];
const wideVideo = (f, inner = '') => `<div class="preview">${ph(f, '', '50% 25%')}${inner}</div>`;

def('F170', pick('Novo vídeo', 1, kind(true) + sources([['image', 'Galeria'], ['camera', 'Gravar']]) + grid(CLIPS.map((f, i) => tile(f, { pick: true, sel: i === 0, video: ['0:42', '0:15', '1:02', '0:31'][i % 4] })), 'g3 tight'), 'F171'));
def('F171', pick('Editar vídeo', 2, wideVideo('vlog-tripe', `<span class="playbig">${ico('play')}</span>`) + chips(['Corte', 'Capa', 'Áudio'], 0, 'center') + `<div class="trim">${Array.from({ length: 8 }, () => ph('vlog-tripe')).join('')}<span class="win"></span></div><div class="trim-t"><span>0:00</span><b>32 s</b><span>0:42</span></div>`, 'F172'));
def('F172', pick('Legenda', 3, `<div class="capt"><span class="thumb lg">${ph('vlog-tripe')}</span><textarea placeholder="escreva uma legenda…">bastidor do vídeo de sábado</textarea></div>${list([{ i: 'users', t: 'Marcar pessoas', right: '<span class="meta">@bia</span>' }, { i: 'tag', t: 'Tags', right: '<span class="meta">#bastidor</span>' }, { i: 'globe', t: 'Quem vê', right: '<span class="meta">Público</span>' }])}`, 'F173'));
def('F173', pick('Revisar vídeo', 4, `${wideVideo('vlog-tripe', `<span class="playbig">${ico('play')}</span><span class="vd">${ico('play')}0:32</span>`)}<p class="caption"><b>voce</b> bastidor do vídeo de sábado <span>#bastidor</span></p>${note('shield', 'Na área pública só entra conteúdo livre.')}`, 'F62', { dock: btn('Publicar vídeo', go('F62') + toast('Vídeo publicado'), 'primary') }));

/* ================= cabeçalhos e menus que dependem da web ================= */
/* estados do feed sem menu lateral ganham volta */
['F67'].forEach((id) => { SCREENS[id].html = head('Feed') + SCREENS[id].html; });

/* chamada em paisagem */
def('F47', full('neon-selfie', `
  <div class="call-top">${ib('back', 'Voltar', ' data-back', 'on-photo')}<span class="plate sm"><i class="livedot"></i>Duda · 00:42</span></div>
  <div class="selfview">${ph('selfie-sueter')}</div>
  <p class="plate consent">${ico('shield')}Vídeo com o consentimento dos dois. Gravar não é permitido.</p>
  <div class="calls">${callBtn('micoff', 'mudo')}${callBtn('phone', 'encerrar', 'F11', 'end')}${callBtn('videooff', 'câmera')}</div>`, { pos: '50% 25%', cls: 'wide' }), 'photo');

/* permissão de notificação é a do navegador */
def('F31', `<div class="desk">
  <div class="osdialog" role="dialog"><h2>clozzy.app quer enviar notificações</h2><p>Mensagens, pedidos e pagamentos. Você escolhe quais.</p><div class="two">${btn('Bloquear', ' data-back', 'sec')}${btn('Permitir', go('F30'), 'primary')}</div></div>
  <div class="aviso">${medal('bell')}<h2>Avisos no computador</h2><p>A prévia não mostra preço nem mídia.</p></div>
  <div class="push">${brand('app-icon-pink-deep', 'appic', '')}<div><b>Clozzy</b><small>tem recado novo pra você 👀</small></div><em>agora</em></div></div>`);

/* ================= EP03 · Direct em três colunas (a lista de conversas é a coluna do meio) ================= */
SCREENS.F09 = { ...SCREENS.F11 };
def('F16', body(`${medal('mail')}<h1>Selecione uma solicitação</h1><p>Gente que você ainda não conhece. Você decide quem entra.</p>`, 'center'));

/* ================= EP33 · lives ================= */
PEOPLE.marina = ['Marina Alves', 'marina', 'ringlight-neon'];
const liveCard = (f, name, t, n) => `<button class="pcard"${go('F160')}>${ph(f, '', '50% 25%')}<span class="onair"><i></i>ao vivo · ${n}</span><span class="plate"><b>${name}</b><small>${t}</small></span></button>`;
def('F159', head('Lives', { noback: true, right: ib('video', 'Iniciar live', go('F162')) }) + body(`
  ${chips(['Ao vivo', 'Próximas'])}
  <div class="pgrid lives">${liveCard('ringlight-neon', '@marina', 'make e conversa', '1,2 mil')}${liveCard('ringlight-sorriso', '@lara', 'me arrumando', '842')}${liveCard('danca-janela', '@bia', 'ensaio aberto', '310')}${liveCard('amigas-video', '@duda', 'papo com as meninas', '128')}</div>
  <p class="hint">Entre e saia quando quiser. Não precisa de cadastro.</p>`) + tabs('Shorts'));

const said2 = (k, t) => `<p class="lmsg"><b>@${k}</b> ${t}</p>`;
def('F160', full('ringlight-neon', `
  <div class="line">${`<button class="tag"${go('F161')}>${av('marina', 36)}<span><b>@marina</b><small>1,2 mil assistindo</small></span></button>`}<span class="onair"><i></i>ao vivo</span><span class="sp"></span>${ib('x', 'Sair da live', go('F164'), 'on-photo')}</div>
  <div class="lchat">${said2('bia', 'oi oi 👋')}${said2('duda', 'que luz linda')}${said2('ju', '🔥🔥')}${said2('tati', 'qual é o batom?')}</div>
  <div class="composer on-photo"><div class="inp pill"><input placeholder="comentar…"></div>${ib('send', 'Enviar', toast('Comentário enviado'), 'primary')}<button class="ib on-photo" data-like="1" aria-label="Curtir">${ico('heart')}</button></div>`), 'photo');

def('F161', head('Ao vivo') + body(`
  <div class="req-head">${av('marina', 120, 'story')}<h2>@marina</h2><p><span class="onair"><i></i>ao vivo agora</span></p></div>
  ${stats([['1,2 mil', 'assistindo'], ['8,4 mil', 'seguem']])}
  <div class="two">${btn('Seguir', toast('Você está seguindo @marina'), 'primary')}${btn('Ver perfil', go('F54'), 'sec', 'user')}</div>`) + dock(btn('Voltar à live', go('F160'), 'ghost', 'play')));

def('F162', head('Nova live', { close: true }) + body(`
  <div class="cam">${ph('ringlight-sorriso', '', '50% 25%')}<span class="plate sm">${ico('camera')}prévia da câmera</span></div>
  ${field('Título da live', 'me arrumando pra sair', 'sobre o que é?')}
  <h3>Quem assiste</h3>${chips(['Público', 'Close'])}
  ${hint('Na área pública só entra conteúdo livre.')}`) + dock(btn('Ir ao ar', go('F163'), 'primary', 'video')), 'creator');

def('F163', full('ringlight-sorriso', `
  <div class="line"><span class="onair"><i></i>ao vivo</span><span class="plate sm">${ico('eye')}842 assistindo</span><span class="sp"></span>${btn('Encerrar', go('F164'), 'primary sm')}</div>
  <div class="lchat">${said2('bia', 'chegueiii')}${said2('duda', 'top demais')}${said2('mel', '❤️')}</div>
  <div class="live-acts">${btn('Moderação', go('F127'), 'sec', 'shield')}${btn('Convidar', toast('Link da live copiado'), 'sec', 'plus')}</div>`, { cls: 'wide', pos: '50% 25%' }), 'photo');

def('F164', body(`
  ${av('marina', 120, 'story')}<h1>Live encerrada</h1><p>@marina · 42 min</p>`, 'center') + dock(btn('Ver perfil', go('F54'), 'primary') + btn('Assistir replay', toast('Abrindo o replay'), 'sec', 'play') + btn('Voltar às lives', go('F159'), 'ghost')));

/* ================= EP34 · limitar por região ================= */
def('F165', body(`
  ${medal('globe')}<h1>Conferindo sua região</h1><p>O país vem da sua conexão e vale para esta visita.</p>
  ${card(`<div class="kv"><span>país</span><b>🇧🇷 Brasil</b></div>`)}`, 'center') + dock(btn('Continuar', go('F167'), 'primary') + btn('Ver aviso de bloqueio', go('F166'), 'text')));

def('F166', body(`${medal('block')}<h1>Indisponível<br>por aqui</h1><p>Este conteúdo não está disponível na sua região (Brasil).</p>`, 'center') + dock(btn('Voltar', go('F167'), 'primary')));

def('F167', head('Shorts', { noback: true }) + body(`
  ${note('globe', 'Você vê só quem está liberado no Brasil.')}
  <div class="grid g4">${['danca-tripe', 'danca-janela', 'vlog-tripe', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'ringlight-neon', 'selfie-perto'].map((f) => tile(f, { go: 'F83', cls: 'story', video: '0:15' })).join('')}</div>`) + tabs('Shorts'));

def('F168', head('Limitar por região') + body(`
  ${chips(['Permitir', 'Bloquear'], 0, 'seg')}
  <label class="search">${ico('search')}<input placeholder="buscar país"></label>
  ${list([{ t: '🇧🇷 Brasil', sw: true }, { t: '🇵🇹 Portugal', sw: true }, { t: '🇺🇸 Estados Unidos', sw: false }, { t: '🇦🇷 Argentina', sw: false }])}
  ${hint('Vale para perfil, shorts, lives e close.')}`) + dock(btn('Salvar', go('F136') + toast('Regiões salvas'), 'primary')), 'creator');

def('F169', head('Close · regiões') + body(`
  ${note('globe', 'O close usa a mesma lista de países do seu perfil.')}
  ${list([{ t: 'Só países liberados', s: 'Brasil e Portugal', sw: true }])}
  ${hint('Fora dessa lista, a compra e o Pix ficam bloqueados.')}`) + dock(btn('Editar lista', go('F168'), 'primary', 'edit') + btn('Salvar', go('F110') + toast('Regiões do close salvas'), 'ghost')), 'creator');

/* ================= atalhos até as telas novas ================= */
addRows('F126', [{ i: 'globe', t: 'Sua região', s: 'o que está disponível onde você está', go: 'F165' }]);
addRows('F136', [{ i: 'globe', t: 'Limitar por região', go: 'F168' }]);
addRows('F128', [{ i: 'video', t: 'Entrar ao vivo', go: 'F162' }], true);
addRows('F110', [{ i: 'globe', t: 'Regiões do close', go: 'F169' }]);
}
