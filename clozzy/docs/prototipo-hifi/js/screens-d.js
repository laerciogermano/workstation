/* F159–F173 e ajustes do wireframe atual · publicar foto e vídeo, lives, região (só no mobile; a web tem os seus em web/js) */
'use strict';
{ /* bloco: os nomes daqui não colidem com os da outra versão */

/* troca um trecho de uma tela já definida; avisa se o trecho sumir */
const swap = (id, a, b) => {
  if (!SCREENS[id] || !SCREENS[id].html.includes(a)) { console.error('swap sem alvo', id, a); return; }
  SCREENS[id].html = SCREENS[id].html.replace(a, () => b);
};
/* acrescenta linhas no começo da primeira lista da tela */
const addRows = (id, rows) => swap(id, '<div class="list">', '<div class="list">' + rows.map(row).join(''));

/* ================= publicar foto ================= */
swap('F64', '<h1>Editar</h1>', '<h1>Editar foto</h1>');
swap('F66', '<h1>Revisar</h1>', '<h1>Revisar foto</h1>');
swap('F66', '<span>Publicar</span>', '<span>Publicar foto</span>');

/* ================= publicar vídeo no feed ================= */
const VIDEOS = ['vlog-tripe', 'danca-tripe', 'danca-janela', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'tripe-arara', 'amigas-video', 'ringlight-neon'];
const videoPrev = (inner = '') => `<div class="preview">${ph('vlog-tripe', '', '50% 25%')}<span class="playbig">${ico('play')}</span>${inner}</div>`;

def('F170', pick('Novo vídeo', 1, chips([['Foto', 'F63'], ['Vídeo']], 1, 'seg') + sources([['image', 'Galeria'], ['camera', 'Gravar']]) + grid(VIDEOS.map((f, i) => tile(f, { pick: true, sel: i === 0, video: ['0:42', '0:15', '1:02', '0:31'][i % 4] })), 'g3 tight'), 'F171'));
def('F171', pick('Editar vídeo', 2, `${videoPrev()}${chips(['Corte', 'Capa', 'Áudio'], 0, 'center')}<div class="trim">${Array.from({ length: 8 }, () => ph('vlog-tripe')).join('')}<span class="win"></span></div><div class="trim-t"><span>0:00</span><b>32 s</b><span>0:42</span></div>`, 'F172'));
def('F172', pick('Legenda', 3, `<div class="capt"><span class="thumb lg">${ph('vlog-tripe')}</span><textarea placeholder="escreva uma legenda…">bastidor do vídeo de sábado</textarea></div>${list([{ i: 'users', t: 'Marcar pessoas', right: '<span class="meta">@bia</span>' }, { i: 'tag', t: 'Tags', right: '<span class="meta">#bastidor</span>' }, { i: 'globe', t: 'Quem vê', right: '<span class="meta">Público</span>' }])}`, 'F173'));
def('F173', pick('Revisar vídeo', 4, `${videoPrev()}<p class="caption"><b>voce</b> bastidor do vídeo de sábado <span>#bastidor</span></p>${note('shield', 'A capa pública mostra só conteúdo livre.')}`, 'F62', { dock: btn('Publicar vídeo', go('F62') + toast('Vídeo publicado'), 'primary') }));

/* ================= EP33 · lives ================= */
PEOPLE.marina = ['Marina Alves', 'marina', 'ringlight-neon'];
const liveCard = (f, name, t, n) => `<button class="pcard"${go('F160')}>${ph(f, '', '50% 25%')}<span class="onair"><i></i>ao vivo · ${n}</span><span class="plate"><b>${name}</b><small>${t}</small></span></button>`;
const liveMsg = (k, t) => `<p class="lmsg"><b>@${k}</b> ${t}</p>`;

def('F159', head('Lives', { noback: true, right: ib('video', 'Iniciar live', go('F162')) }) + body(`
  ${chips(['Ao vivo', 'Próximas'], 0, 'seg')}
  <div class="pgrid">${liveCard('ringlight-neon', '@marina', 'make e conversa', '1,2 mil')}${liveCard('ringlight-sorriso', '@lara', 'me arrumando', '842')}${liveCard('danca-janela', '@bia', 'ensaio aberto', '310')}${liveCard('amigas-video', '@duda', 'papo com as meninas', '128')}</div>
  <p class="hint">Entre e saia quando quiser. Não precisa de cadastro.</p>`) + tabs('Lives'));

def('F160', full('ringlight-neon', `
  <div class="line"><button class="tag"${go('F161')}>${av('marina', 36)}<span><b>@marina</b><small>1,2 mil assistindo</small></span></button><span class="onair"><i></i>ao vivo</span><span class="sp"></span>${ib('x', 'Sair da live', go('F164'), 'on-photo')}</div>
  <div class="lchat">${liveMsg('bia', 'oi oi 👋')}${liveMsg('duda', 'que luz linda')}${liveMsg('ju', '🔥🔥')}${liveMsg('tati', 'qual é o batom?')}</div>
  <div class="composer on-photo"><div class="inp pill"><input placeholder="comentar…"></div>${ib('send', 'Enviar', toast('Comentário enviado'), 'on-photo')}<button class="ib on-photo like" data-like="1" aria-label="Curtir">${ico('heart')}</button></div>`, { pos: '72% 50%' }), 'photo');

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
  <div class="line"><span class="onair"><i></i>ao vivo</span><span class="plate sm">${ico('eye')}842</span><span class="sp"></span>${btn('Encerrar', go('F164'), 'primary sm')}</div>
  <div class="lchat">${liveMsg('bia', 'chegueiii')}${liveMsg('duda', 'top demais')}${liveMsg('mel', '❤️')}</div>
  <div class="live-acts">${btn('Moderação', go('F127'), 'sec', 'shield')}${btn('Convidar', toast('Link da live copiado'), 'sec', 'plus')}</div>`, { pos: '50% 25%' }), 'photo');

def('F164', body(`
  ${av('marina', 120, 'story')}<h1>Live encerrada</h1><p>@marina · 42 min</p>`, 'center') + dock(btn('Ver perfil', go('F54'), 'primary') + btn('Assistir replay', toast('Abrindo o replay'), 'sec', 'play') + btn('Voltar às lives', go('F159'), 'ghost')));

/* ================= EP34 · limitar por região ================= */
def('F165', body(`
  ${medal('globe')}<h1>Conferindo sua região</h1><p>O país vem da sua conexão e libera ou bloqueia o conteúdo.</p>
  ${card(`<div class="kv"><span>país</span><b>🇧🇷 Brasil</b></div>`)}`, 'center') + dock(btn('Continuar', go('F167'), 'primary') + btn('Ver aviso de bloqueio', go('F166'), 'text')));

def('F166', body(`${medal('block')}<h1>Indisponível<br>por aqui</h1><p>Este conteúdo não está disponível na sua região (Brasil).</p>`, 'center') + dock(btn('Voltar', go('F167'), 'primary')));

def('F167', head('Shorts', { noback: true }) + body(`
  ${note('globe', 'Você vê só quem está liberado no Brasil.')}
  ${grid(['danca-tripe', 'danca-janela', 'vlog-tripe', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'ringlight-neon', 'selfie-perto', 'tripe-arara'].map((f) => tile(f, { go: 'F83', cls: 'story', video: '0:15' })), 'g3 tight')}`) + tabs('Shorts'));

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
addRows('F128', [{ i: 'video', t: 'Entrar ao vivo', go: 'F162' }]);
addRows('F110', [{ i: 'globe', t: 'Regiões do close', go: 'F169' }]);
}
