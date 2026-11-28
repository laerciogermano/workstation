/* F54–F101 · perfil, feed, stories, destaques, shorts, explorar, cadastro */
'use strict';

/* ================= EP15 · perfil ================= */
const hl = (img, t, f = 'F81') => `<button class="hl"${go(f)}><span class="ringg">${ph(img)}</span>${t}</button>`;
const profileHead = (k, o = {}) => `
  <div class="cover">${ph(o.cover || 'ringlight-rosa')}${ib('back', 'Voltar', ' data-back', 'on-photo')}${ib('share', 'Compartilhar', go('F61'), 'on-photo r')}</div>
  <div class="ph-head">${av(k, 84, o.ring || 'story')}<div class="ph-nums"><span><b>84</b>posts</span><span><b>12 mil</b>seguem</span><span><b>310</b>seguindo</span></div></div>
  <div class="ph-name"><h2>${PEOPLE[k][0]}${o.close ? sealClose() : ''}</h2><p>${o.bio || 'conversa boa, make de 5 minutos e bastidor'}</p></div>`;
const previews = ['make-sorriso', 'ringlight-sorriso', 'selfie-perto', 'make-ringlight', 'vlog-tripe', 'make-paleta'];

def('F54', body(`
  ${profileHead('lara')}
  <div class="two pad">${btn('Seguir', go('F57'), 'primary')}${btn('Mensagem', go('F11'), 'sec')}</div>
  <div class="pad">${btn('Entrar no close', go('F109'), 'ghost close', '')}</div>
  <div class="hls">${hl('amigas-cafe', 'viagens')}${hl('vlog-tripe', 'bastidores')}${hl('make-paleta', 'make')}</div>
  ${grid(previews.map((f, i) => tile(f, { go: 'F83', video: i % 3 === 0 ? '0:42' : '' })), 'g3 flush')}`, 'nopad') + tabs('Explorar'), 'profile');

def('F55', body(`
  ${profileHead('mel', { cover: 'make-mesa', bio: 'testo produto barato contra caro' })}
  <div class="two pad">${btn('Pedir para seguir', toast('Pedido enviado'), 'primary')}${btn('Mensagem', go('F14'), 'sec')}</div>
  <div class="private">${ico('lock')}<b>Conta privada</b><span>Só quem Mel aceitar vê os posts.</span></div>
  ${grid(['make-paleta', 'make-ringlight', 'make-sorriso'].map((f) => `<div class="tile locked">${ph(f)}<span class="lk">${ico('lock')}</span></div>`), 'g3 flush')}`, 'nopad') + tabs('Explorar'), 'profile');

def('F56', head('Quem vê meu perfil') + body(`
  ${list([
    { i: 'globe', t: 'Público', s: 'qualquer pessoa vê sua grade', rd: false },
    { i: 'lock', t: 'Privado', s: 'só quem você aceita', rd: true },
  ])}
  ${note('users', 'Com o perfil privado, novos seguidores viram pedidos.')}
  ${list([{ i: 'users', t: 'Pedidos para seguir', right: '<span class="count">3</span>', go: 'F60' }, { i: 'eye', t: 'Quem viu meu perfil', go: 'F59' }])}`) + dock(btn('Salvar', toast('Privacidade salva'), 'primary')));

def('F57', body(`
  ${profileHead('lara')}
  <div class="two pad">${btn('Seguindo', go('F58'), 'sec', 'check')}${btn('Mensagem', go('F11'), 'primary')}</div>
  <div class="pad">${btn('Entrar no close', go('F109'), 'ghost close')}</div>
  ${grid(previews.map((f) => tile(f, { go: 'F83' })), 'g3 flush')}
  <div class="toastfix">${ico('check')}Você está seguindo Lara</div>`, 'nopad'), 'profile');

def('F58', sheet('ringlight-rosa', `
  <div class="aviso">${av('lara', 84)}<h2>Deixar de seguir Lara?</h2><p>Se o perfil for privado, você precisa pedir de novo.</p></div>
  ${btn('Deixar de seguir', go('F54'), 'primary')}${btn('Cancelar', ' data-back', 'ghost')}`, { blur: true }), 'photo');

def('F59', head('Quem viu') + body(`
  ${stats([['128', 'hoje'], ['742', 'em 7 dias']])}
  ${list([['duda', 'há 5 min'], ['bia', 'há 20 min'], ['ju', 'há 1 h'], ['nina', 'ontem']].map(([k, h]) => ({ av: k, t: PEOPLE[k][0], s: h, right: mini('Seguir', toast('Seguindo')), go: 'F54' })))}
  <div class="veiled">${list([{ av: 'mel', t: 'Mais visitas', s: 'complete seus dados' }, { av: 'tati', t: 'Mais visitas', s: 'complete seus dados' }])}</div>`) + dock(btn('Completar dados para ver todos', go('F94'), 'primary')));

def('F60', head('Pedidos para seguir') + body(`
  ${hint('Seu perfil é privado. Você decide quem entra.')}
  <div class="list">${['tati', 'nina', 'ju'].map((k) => `<div class="req">${av(k, 50)}<span class="tx"><b>${PEOPLE[k][0]}</b><small>@${PEOPLE[k][1]}</small></span>${mini('Aceitar', toast('Pedido aceito'), 'primary')}${ib('x', 'Recusar', toast('Pedido recusado'), 'sm')}</div>`).join('')}</div>`));

def('F61', sheet('ringlight-rosa', `
  <h2>Compartilhar perfil</h2>
  <div class="linkbox"><span>clozzy.app/@lara</span>${ib('copy', 'Copiar', toast('Link copiado'))}</div>
  <div class="apps">${[['chat', 'Direct', 'F09'], ['image', 'Story', 'F74'], ['link', 'Copiar', ''], ['more', 'Mais', '']].map(([i, t, f]) => `<button${f ? go(f) : toast('Link copiado')}><span>${ico(i)}</span>${t}</button>`).join('')}</div>
  ${btn('Compartilhar', toast('Escolha para onde enviar'), 'primary', 'share')}`, { blur: true }), 'photo');

/* ================= EP16 · feed ================= */
const post = (k, img, text, o = {}) => `<article class="post"><header><button class="who"${go('F54')}>${av(k, 36)}<span><b>${PEOPLE[k][1]}</b><small>${o.when || '2 h'}</small></span></button>${ib('more', 'Mais', go('F127'), 'sm')}</header>
  <div class="media">${ph(img, '', o.pos)}</div>
  <div class="acts"><button data-like="1" class="${o.liked ? 'on' : ''}"${go(o.likeGo)} aria-label="Curtir">${ico('heart')}</button><button${go('F68')} aria-label="Comentar">${ico('chat')}</button><button${go('F11')} aria-label="Enviar">${ico('send')}</button><span class="sp"></span><button data-like="1" class="${o.saved ? 'on save' : 'save'}"${go(o.saveGo)} aria-label="Salvar">${ico('save')}</button></div>
  <p><b>${o.likes || '842'} curtidas</b></p><p><b>${PEOPLE[k][1]}</b> ${text}</p></article>`;

def('F62', brandTop(ib('plus', 'Publicar', go('F63')) + ib('bell', 'Notificações', go('F20'), 'dot')) + body(`
  <div class="stories"><button${go('F74')}><span class="av add" style="--s:62px">${ico('plus')}</span>seu story</button>${[['lara', 'close'], ['bia', 'story'], ['duda', 'story'], ['mel', 'story'], ['ju', 'story']].map(([k, r]) => `<button${go('F70')}>${av(k, 62, r)}${PEOPLE[k][1]}</button>`).join('')}</div>
  ${post('bia', 'danca-janela', 'ensaio na janela, quem entra comigo?', { pos: '50% 30%', likeGo: 'F67', saveGo: 'F69' })}
  ${post('mel', 'make-paleta', 'a paleta da semana', { when: '5 h' })}`, 'nopad') + tabs('Shorts'));

const pick = (t, n, cells, next, o = {}) => head(t, { close: n === 1, right: `<span class="stepno">${n}/4</span>` }) + body(`${steps(n)}${cells}`, 'publish') + dock(o.dock || btn(o.cta || 'Próximo', go(next), 'primary'));
const gallery = (imgs, sel = [0]) => grid(imgs.map((f, i) => tile(f, { pick: true, sel: sel.includes(i), video: i % 4 === 2 ? '0:15' : '' })), 'g3 tight');
const sources = (items) => `<div class="sources">${items.map(([i, t]) => `<button data-radio>${ico(i)}${t}</button>`).join('')}</div>`;
const ROLL = ['amigas-cafe', 'make-sorriso', 'danca-tripe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'espelho-casaco', 'make-mesa', 'selfie-sueter'];

def('F63', pick('Nova foto', 1, chips([['Foto'], ['Vídeo', 'F170']], 0, 'seg') + sources([['image', 'Galeria'], ['camera', 'Câmera']]) + grid(ROLL.map((f, i) => tile(f, { pick: true, sel: i === 0 })), 'g3 tight'), 'F64'));
def('F64', pick('Editar', 2, `<div class="preview">${ph('amigas-cafe')}<span class="cropgrid"></span></div>${chips(['Original', 'Cortar', 'Filtro'], 0, 'center')}<div class="fx">${['original', 'quente', 'frio', 'p&b', 'claro'].map((f, i) => `<button class="f${i}${i ? '' : ' on'}" data-radio>${ph('amigas-cafe')}<span>${f}</span></button>`).join('')}</div>`, 'F65'));
def('F65', pick('Legenda', 3, `<div class="capt"><span class="thumb lg">${ph('amigas-cafe')}</span><textarea placeholder="escreva uma legenda…">café de sábado com as meninas</textarea></div>${list([{ i: 'users', t: 'Marcar pessoas', right: '<span class="meta">@duda</span>' }, { i: 'tag', t: 'Tags', right: '<span class="meta">#café #sábado</span>' }, { i: 'globe', t: 'Quem vê', right: '<span class="meta">Público</span>' }])}`, 'F66'));
def('F66', pick('Revisar', 4, `<div class="preview">${ph('amigas-cafe')}</div><p class="caption"><b>voce</b> café de sábado com as meninas <span>#café</span></p>${note('shield', 'A capa pública mostra só conteúdo livre.')}`, 'F62', { dock: btn('Publicar', go('F62') + toast('Publicado'), 'primary') }));

def('F67', body(`<div class="feedfull">${post('bia', 'danca-janela', 'ensaio na janela, quem entra comigo?', { pos: '50% 30%', liked: true, likes: '843' })}<span class="bigheart">${ico('heart')}</span></div>`, 'nopad') + tabs('Shorts'));

const comment = (k, t, h, likes = 0) => `<div class="comment">${av(k, 34)}<div><p><b>${PEOPLE[k][1]}</b> ${t}</p><small>${h} · responder${likes ? ` · ${likes} curtidas` : ''}</small></div><button data-like="1" aria-label="Curtir">${ico('heart')}</button></div>`;
const commentBar = (send = 'F68') => `<div class="composer">${av('voce', 34)}<div class="inp pill"><input placeholder="comentar…"></div>${ib('send', 'Enviar', toast('Comentário enviado'), 'primary')}</div>`;

def('F68', head('Comentários') + body(`${comment('duda', 'amei a luz dessa janela', '1 h', 12)}${comment('mel', 'passa o passo a passo!', '58 min', 4)}${comment('ju', 'legal demais 👏', '40 min')}${comment('nina', 'quando é o próximo?', '12 min')}`) + commentBar());

def('F69', head('Feed') + body(`<div class="feedfull">${post('bia', 'danca-janela', 'ensaio na janela, quem entra comigo?', { pos: '50% 30%', saved: true })}</div><div class="toastfix">${ico('check')}Salvo na sua coleção</div>`, 'nopad'));

/* ================= EP17 · stories ================= */
const storyTop = (k, when, o = {}) => `<div class="story-top"><div class="segs">${[100, 45, 0].map((w) => `<i><b style="width:${w}%"></b></i>`).join('')}</div><div class="line">${tagPerson(k, when)}${o.seal ? sealClose() : ''}<span class="sp"></span>${ib('x', 'Fechar', go('F62'), 'on-photo')}</div></div>`;
const storyReply = (liked = false) => `<div class="story-reply"><button class="inp pill"${go('F72')}>enviar mensagem…</button><button class="ib on-photo${liked ? ' liked' : ''}" data-like="1" aria-label="Curtir"${go(liked ? '' : 'F71')}>${ico('heart')}</button>${ib('smile', 'Reagir', go('F73'), 'on-photo')}</div>`;

def('F70', full('neon-selfie', storyTop('duda', '2 h') + `<div class="story-tools">${chips([['Público'], ['Close']], 0, 'seg')}${btn('Publicar', go('F74'), 'primary sm', 'plus')}</div><p class="bubble">bastidor do<br>ensaio de hoje</p>` + storyReply()), 'photo');
def('F71', full('neon-selfie', storyTop('duda', '2 h') + `<span class="bigheart">${ico('heart')}</span><p class="plate center">Você curtiu</p>` + storyReply(true)), 'photo');
def('F72', full('neon-selfie', storyTop('duda', '2 h') + `<span class="sp"></span><div class="story-msg">${msg('que música é essa?', true)}</div><div class="composer on-photo"><div class="inp pill"><input value="me passa o nome?"></div>${ib('send', 'Enviar', go('F70') + toast('Enviada no Direct'), 'primary')}</div>`), 'photo');
def('F73', full('neon-selfie', storyTop('duda', '2 h') + `<span class="sp"></span><div class="reacts">${['😂', '🔥', '😍', '👏', '😮', '🥹'].map((e) => `<button${toast('Reação enviada')}>${e}</button>`).join('')}</div>` + storyReply()), 'photo');

def('F74', pick('Novo story', 1, sources([['image', 'Foto'], ['video', 'Vídeo'], ['camera', 'Câmera'], ['type', 'Texto']]) + gallery(['amigas-selfie', 'danca-janela', 'ringlight-neon', 'espelho-ruiva', 'selfie-perto', 'vlog-tripe', 'make-ringlight', 'compras-selfie', 'neon-selfie'], [8]), 'F75'));
def('F75', pick('Editar', 2, `<div class="preview tall">${ph('neon-selfie')}<span class="bubble in">ensaio de hoje</span></div><div class="tools">${[['image', 'Filtro'], ['sticker', 'Figura'], ['music', 'Música'], ['type', 'Texto']].map(([i, t]) => `<button data-radio>${ico(i)}${t}</button>`).join('')}</div>`, 'F76'));
def('F76', pick('Quem vê', 3, `${list([
  { i: 'globe', t: 'Público', s: 'todo mundo', rd: true },
  { lead: `<span class="lead">${star()}</span>`, t: 'Close friends', s: 'só quem entrou no seu close', rd: false },
  { i: 'users', t: 'Uma lista', s: 'escolha quem', rd: false },
])}${note('clock', 'Stories somem em 24 h. Dá para guardar em Destaques.')}`, 'F77'));
def('F77', pick('Enviar', 4, `<div class="preview tall">${ph('neon-selfie')}<span class="bubble in">ensaio de hoje</span></div>${card(`<div class="kv"><span>quem vê</span><b>Público</b></div><div class="kv"><span>some em</span><b>24 horas</b></div>`)}`, 'F70', { dock: btn('Publicar story', go('F70') + toast('Story no ar'), 'primary') }));

/* ================= EP18 · destaques ================= */
def('F78', head('Destaques', { right: ib('plus', 'Novo destaque', go('F79')) }) + body(`
  <div class="hls">${hl('amigas-cafe', 'viagens')}${hl('vlog-tripe', 'bastidores')}${hl('make-paleta', 'make')}<button class="hl"${go('F79')}><span class="ringg add">${ico('plus')}</span>novo</button></div>
  ${hint('Stories guardados continuam no seu perfil depois das 24 h.')}
  ${list([
    { img: 'amigas-cafe', t: 'viagens', s: '5 stories', go: 'F80' },
    { img: 'vlog-tripe', t: 'bastidores', s: '8 stories', go: 'F80' },
    { img: 'make-paleta', t: 'make', s: '3 stories', go: 'F82' },
  ])}`));

def('F79', head('Novo destaque', { close: true }) + body(`
  ${field('Nome', 'viagens', 'ex.: viagens')}
  <h3>Escolha os stories</h3>
  ${grid(['amigas-cafe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'danca-janela', 'amigas-video'].map((f, i) => tile(f, { pick: true, sel: i === 0 || i === 2, cls: 'story' })), 'g3 tight')}`) + dock(btn('Criar destaque', go('F78') + toast('Destaque criado'), 'primary')));

def('F80', head('Capa do destaque') + body(`
  <div class="avatar-edit"><span class="ringg xl">${ph('amigas-cafe')}</span></div>
  <div class="frames">${['amigas-cafe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'amigas-video'].map((f, i) => `<button class="${i ? '' : 'on'}" data-radio>${ph(f)}</button>`).join('')}</div>
  <div class="two">${btn('Escolher frame', toast('Arraste para escolher'), 'sec', 'crop')}${btn('Enviar foto', toast('Galeria aberta'), 'sec', 'upload')}</div>`, 'center') + dock(btn('Salvar capa', go('F78') + toast('Capa salva'), 'primary') + btn('Remover stories', go('F82'), 'text')));

def('F81', full('amigas-cafe', `<div class="story-top"><div class="segs">${[100, 0, 0, 0, 0].map((w, i) => `<i><b style="width:${i === 0 ? 70 : w}%"></b></i>`).join('')}</div><div class="line">${tagPerson('lara', 'viagens · 1/5', 'F54')}<span class="sp"></span>${ib('x', 'Fechar', ' data-back', 'on-photo')}</div></div><p class="bubble">parada pro café<br>na estrada</p>` + storyReply(), { pos: '40% 50%' }), 'photo');

def('F82', sheet('amigas-cafe', `
  <div class="aviso"><span class="ringg">${ph('amigas-cafe')}</span><h2>Remover do destaque?</h2><p>O story sai de “viagens”.</p></div>
  ${btn('Remover story', go('F78') + toast('Story removido'), 'primary')}${btn('Apagar o destaque inteiro', go('F78') + toast('Destaque apagado'), 'ghost')}${btn('Cancelar', ' data-back', 'text')}`, { blur: true }), 'photo');

/* ================= EP19 · shorts públicos ================= */
const shortTop = () => `<div class="short-top">${brand('logo-estrela-preto-transparente', 'logo')}<span class="sp"></span>${chips([['Para você'], ['Feed', 'F62']], 0, 'seg')}${ib('plus', 'Publicar short', go('F87'), 'on-photo')}</div>`;
const shortBase = (k, text, o = {}) => `${side([['heart', o.likes || '1,2 mil', o.liked ? '' : 'F84', o.liked], ['chat', '86', 'F85'], ['save', 'salvar', o.saved ? '' : 'F86', o.saved], ['share', 'enviar', 'F61']])}<div class="short-info">${tagPerson(k, 'Curitiba')}<p>${text}</p><button class="followpill"${toast('Seguindo')}>Seguir</button></div>`;

def('F83', full('danca-tripe', shortTop() + shortBase('bia', 'coreô nova, repara no refrão'), { cls: 'short' }) + tabs('Shorts'), 'photo shorts');
def('F84', full('danca-tripe', shortTop() + `<span class="bigheart">${ico('heart')}</span>` + shortBase('bia', 'coreô nova, repara no refrão', { liked: true, likes: '1,2 mil' }), { cls: 'short' }) + tabs('Shorts'), 'photo shorts');

def('F85', sheet('danca-tripe', `
  <h2>86 comentários</h2>
  <div class="comments">${comment('duda', 'o refrão ficou perfeito', '1 h', 24)}${comment('mel', 'faz tutorial lento?', '40 min', 8)}${comment('nina', 'tentei e caí kkkk', '12 min', 3)}</div>
  ${commentBar()}`, { top: shortTop() }), 'photo');

def('F86', full('danca-tripe', shortTop() + shortBase('bia', 'coreô nova, repara no refrão', { saved: true }) + `<div class="toastfix">${ico('check')}Salvo na sua coleção</div>`, { cls: 'short' }) + tabs('Shorts'), 'photo shorts');

def('F87', pick('Novo short', 1, sources([['image', 'Galeria'], ['camera', 'Gravar']]) + grid(['danca-tripe', 'danca-janela', 'vlog-tripe', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'tripe-arara', 'selfie-perto', 'amigas-video'].map((f, i) => tile(f, { pick: true, sel: i === 0, video: ['0:15', '0:31', '1:02', '0:09'][i % 4], cls: 'story' })), 'g3 tight'), 'F88'));
def('F88', pick('Cortar', 2, `<div class="preview tall">${ph('danca-tripe')}<span class="playbig">${ico('play')}</span></div><div class="trim">${Array.from({ length: 8 }, () => ph('danca-tripe')).join('')}<span class="win"></span></div><div class="trim-t"><span>0:00</span><b>15 s</b><span>0:15</span></div>`, 'F89', { dock: `<div class="two">${btn('Voltar', ' data-back', 'sec')}${btn('Próximo', go('F89'), 'primary')}</div>` }));
def('F89', pick('Capa', 3, `<div class="preview tall">${ph('danca-tripe', '', '50% 20%')}</div><div class="frames">${['20%', '35%', '50%', '65%', '80%'].map((p, i) => `<button class="${i ? '' : 'on'}" data-radio>${ph('danca-tripe', '', '50% ' + p)}</button>`).join('')}</div>${chips(['Frame do vídeo', 'Enviar imagem'], 0, 'center')}`, 'F90'));
def('F90', pick('Legenda', 4, `<div class="capt"><span class="thumb lg tall">${ph('danca-tripe')}</span><textarea placeholder="escreva a legenda…">coreô nova, repara no refrão</textarea></div>${list([{ i: 'user', t: 'Abrir meu perfil pelo short', sw: true }, { i: 'chat', t: 'Permitir comentários', sw: true }])}${note('shield', 'Shorts públicos aceitam só conteúdo livre.')}`, 'F83', { dock: btn('Publicar', go('F83') + toast('Short publicado'), 'primary') }));

/* ================= EP20 · explorar ================= */
/* enquadramento no card: [posição da foto, zoom no rosto] */
const FOCO = { duda: ['50% 12%', 1.15], mel: ['50% 10%', 1.1], ju: ['50% 78%', 1.7, '55% 42%'], bia: ['50% 28%', 1.7, '55% 32%'], tati: ['30% 50%'], lara: ['85% 50%'], nina: ['50% 5%'] };
const shot = (k) => { const [p, z, o] = FOCO[k]; return `<img class="ph" src="${A}img/${PEOPLE[k][2]}.jpg" alt="" loading="lazy" style="object-position:${p}${z ? `;transform:scale(${z});transform-origin:${o || '50% 35%'}` : ''}">`; };
const person = (k, f = 'F54') => `<button class="pcard person" data-on="${isOn(k)}"${go(f)}>${shot(k)}<span class="presence">${dot(k)}${isOn(k) ? 'online agora' : 'offline'}</span><span class="plate"><b>${PEOPLE[k][0]}</b><small>@${PEOPLE[k][1]}</small></span></button>`;
const searchBar = (v = '', attrs = '') => `<label class="search"${attrs}>${ico('search')}<input placeholder="nome ou @" value="${v}"></label>`;

def('F91', brandTop(ib('search', 'Pesquisar', go('F92')) + ib('heart', 'Random Like', go('F17'))) + body(`
  ${presenceTabs()}
  ${chips([['Tudo'], ['Dança', 'F93'], ['Make'], ['Moda'], ['Viagem']])}
  <div class="pgrid">${person('duda')}${person('mel')}${person('ju')}${person('bia')}${person('tati')}${person('lara')}</div>`) + tabs('Explorar'));

def('F92', head('Pesquisar') + body(`
  ${searchBar('ma')}
  ${list([{ av: 'lara', presence: true, t: 'Mariana Alves', s: '@marina · online', go: 'F54' }, { av: 'mel', presence: true, t: 'Mel Costa', s: '@mel · offline', go: 'F55' }, { av: 'ju', presence: true, t: 'Maju Reis', s: '@majureis · offline', go: 'F54' }])}
  <div class="limit">${ico('lock')}<b>Você chegou ao limite de buscas</b><span>Complete sua conta para continuar procurando.</span>${btn('Completar conta', go('F94'), 'primary sm')}</div>`));

def('F93', head('Filtrar') + body(`
  <h3>Categorias</h3>
  ${chips(['Dança', 'Música', 'Make', 'Moda', 'Viagem', 'Games', 'Humor'], 0, 'wrap')}
  <h3>24 pessoas em Dança</h3>
  <div class="pgrid">${person('bia')}${person('duda')}${person('ju')}${person('nina')}</div>`) + dock(btn('Aplicar filtro', go('F91'), 'primary')) + tabs('Explorar'));

/* ================= EP21 · completar cadastro ================= */
def('F94', head('Completar cadastro', { right: '<span class="stepno">1/4</span>' }) + body(`
  ${steps(1)}${title('Como te chamam?', 'Sua conta já existe. Isto só deixa ela mais sua.')}
  ${field('Nome', 'Rafa Carvalho', 'seu nome')}${field('@ do perfil', 'voce', '@voce', `<span class="okmark">${ico('check')}</span>`)}`) + dock(btn('Continuar', go('F100'), 'primary')));

def('F95', head('Sua conta') + body(`
  <div class="profile-card">${av('voce', 64)}<span><b>@voce</b><small>conta ativa</small></span></div>
  ${list([
    { t: 'Identificador', right: '<span class="meta mono">a1b2c3d4…</span>', toast: 'Copiado' },
    { t: 'E-mail', right: '<span class="meta">opcional</span>', go: 'F97' },
    { t: 'Telefone', right: '<span class="meta">—</span>' },
    { t: 'Senha', right: '<span class="meta">opcional</span>', go: 'F99' },
  ])}`) + dock(btn('Editar dados', go('F96'), 'primary', 'edit')));

def('F96', head('Editar dados') + body(`${field('Nome', 'Rafa Carvalho')}${field('@ do perfil', 'voce')}${area('Bio', 'café, dança e conversa boa', 'conte algo sobre você')}`) + dock(btn('Salvar', go('F95') + toast('Dados salvos'), 'primary')));
def('F97', head('Vincular e-mail') + body(`${title('Não perca sua conta', 'Opcional. Com e-mail você entra em outro aparelho.')}${field('E-mail', '', 'seu@email.com')}`) + dock(btn('Enviar código', go('F98'), 'primary', 'mail')));
def('F98', head('Confirmar e-mail') + body(`${title('Confere seu e-mail', 'Mandamos 6 números para rafa@email.com.')}<div class="code">${['4', '8', '1', '', '', ''].map((d, i) => `<i class="${i === 3 ? 'cur' : ''}">${d}</i>`).join('')}</div>${note('mail', 'Código enviado.')}`) + dock(btn('Confirmar', go('F95') + toast('E-mail confirmado'), 'primary') + btn('Reenviar código', toast('Código reenviado'), 'text')));
def('F99', head('Senha') + body(`${title('Crie uma senha', 'Opcional, além do acesso por este aparelho.')}<label class="field"><span>Nova senha</span><div class="inp"><input type="password" value="clozzy2026">${ib('eye', 'Mostrar', '', 'sm')}</div></label><label class="field"><span>Confirmar senha</span><div class="inp"><input type="password" value="clozzy2026"></div></label><p class="hint ok">${ico('check')}8 caracteres ou mais</p>`) + dock(btn('Salvar', go('F95') + toast('Senha salva'), 'primary')));
def('F100', head('Termos', { right: '<span class="stepno">2/4</span>' }) + body(`${steps(2)}
  <div class="terms"><h3>Termos de uso e Privacidade</h3><p>O Clozzy é para maiores de 18 anos. Na área pública só entra conteúdo livre.</p><p>O que é do close fica entre quem entrou. Copiar, gravar ou repassar não é permitido.</p><p>Seus dados são tratados conforme a LGPD. Você pode pedir cópia ou exclusão quando quiser.</p></div>
  ${list([{ t: 'Li e aceito', s: 'versão 1.0 · 28/11/2026', cb: true }])}`) + dock(btn('Continuar', go('F101'), 'primary')));
def('F101', body(`<div class="hero-mark">${brand('simbolo-criadora-no-preto-transparente', 'symbol', 'Clozzy')}</div>${title('Seu close,<br>seu preço.', 'Você decide quem entra e recebe no Pix.')}`, 'center') + dock(btn('Abrir meu close', go('F128'), 'primary') + btn('Agora não', go('F02'), 'text')), 'creator');
