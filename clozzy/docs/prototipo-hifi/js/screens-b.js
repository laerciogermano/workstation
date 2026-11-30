/* EP15–EP21 · perfil, feed, stories, destaques, shorts, explorar, cadastro */
'use strict';

/* ================= EP15 · perfil ================= */
const hl = (img, t, f = 'ep18f04') => `<button class="hl"${go(f)}><span class="ringg">${ph(img)}</span>${t}</button>`;
const profileHead = (k, o = {}) => `
  <div class="cover">${ph(o.cover || 'ringlight-rosa')}${ib('back', 'Voltar', ' data-back', 'on-photo')}${ib('share', 'Compartilhar', go('ep15f08'), 'on-photo r')}</div>
  <div class="ph-head">${av(k, 84, o.ring || 'story')}<div class="ph-nums"><span><b>84</b>posts</span><span><b>12 mil</b>seguem</span><span><b>310</b>seguindo</span></div></div>
  <div class="ph-name"><h2>${PEOPLE[k][0]}${o.close ? sealClose() : ''}</h2><p>${o.bio || 'conversa boa, make de 5 minutos e bastidor'}</p></div>`;
const previews = ['make-sorriso', 'ringlight-sorriso', 'selfie-perto', 'make-ringlight', 'vlog-tripe', 'make-paleta'];

def('ep15f01', body(`
  ${profileHead('lara')}
  <div class="two pad">${btn('Seguir', go('ep15f04'), 'primary')}${btn('Mensagem', go('ep03f02'), 'sec')}</div>
  <div class="pad">${btn('Entrar no close', go('ep22f08'), 'ghost close', '')}</div>
  <div class="hls">${hl('amigas-cafe', 'viagens')}${hl('vlog-tripe', 'bastidores')}${hl('make-paleta', 'make')}</div>
  ${grid(previews.map((f, i) => tile(f, { go: 'ep19f01', video: i % 3 === 0 ? '0:42' : '' })), 'g3 flush')}`, 'nopad') + tabs('Explorar'), 'profile');

def('ep15f02', body(`
  ${profileHead('mel', { cover: 'make-mesa', bio: 'testo produto barato contra caro' })}
  <div class="two pad">${btn('Pedir para seguir', toast('Pedido enviado'), 'primary')}${btn('Mensagem', go('ep03f05'), 'sec')}</div>
  <div class="private">${ico('lock')}<b>Conta privada</b><span>Só quem Mel aceitar vê os posts.</span></div>
  ${grid(['make-paleta', 'make-ringlight', 'make-sorriso'].map((f) => `<div class="tile locked">${ph(f)}<span class="lk">${ico('lock')}</span></div>`), 'g3 flush')}`, 'nopad') + tabs('Explorar'), 'profile');

def('ep15f03', head('Quem vê meu perfil') + body(`
  ${list([
    { i: 'globe', t: 'Público', s: 'qualquer pessoa vê sua grade', rd: false },
    { i: 'lock', t: 'Privado', s: 'só quem você aceita', rd: true },
  ])}
  ${note('users', 'Com o perfil privado, novos seguidores viram pedidos.')}
  ${list([{ i: 'users', t: 'Pedidos para seguir', right: '<span class="count">3</span>', go: 'ep15f07' }, { i: 'eye', t: 'Quem viu meu perfil', go: 'ep15f06' }])}`) + dock(btn('Salvar', toast('Privacidade salva'), 'primary')));

def('ep15f04', body(`
  ${profileHead('lara')}
  <div class="two pad">${btn('Seguindo', go('ep15f05'), 'sec', 'check')}${btn('Mensagem', go('ep03f02'), 'primary')}</div>
  <div class="pad">${btn('Entrar no close', go('ep22f08'), 'ghost close')}</div>
  ${grid(previews.map((f) => tile(f, { go: 'ep19f01' })), 'g3 flush')}
  <div class="toastfix">${ico('check')}Você está seguindo Lara</div>`, 'nopad'), 'profile');

def('ep15f05', sheet('ringlight-rosa', `
  <div class="aviso">${av('lara', 84)}<h2>Deixar de seguir Lara?</h2><p>Se o perfil for privado, você precisa pedir de novo.</p></div>
  ${btn('Deixar de seguir', go('ep15f01'), 'primary')}${btn('Cancelar', ' data-back', 'ghost')}`, { blur: true }), 'photo');

def('ep15f06', head('Quem viu') + body(`
  ${stats([['128', 'hoje'], ['742', 'em 7 dias']])}
  ${list([['duda', 'há 5 min'], ['bia', 'há 20 min'], ['ju', 'há 1 h'], ['nina', 'ontem']].map(([k, h]) => ({ av: k, t: PEOPLE[k][0], s: h, right: mini('Seguir', toast('Seguindo')), go: 'ep15f01' })))}
  <div class="veiled">${list([{ av: 'mel', t: 'Mais visitas', s: 'complete seus dados' }, { av: 'tati', t: 'Mais visitas', s: 'complete seus dados' }])}</div>`) + dock(btn('Completar dados para ver todos', go('ep21f01'), 'primary')));

def('ep15f07', head('Pedidos para seguir') + body(`
  ${hint('Seu perfil é privado. Você decide quem entra.')}
  <div class="list">${['tati', 'nina', 'ju'].map((k) => `<div class="req">${av(k, 50)}<span class="tx"><b>${PEOPLE[k][0]}</b><small>@${PEOPLE[k][1]}</small></span>${mini('Aceitar', toast('Pedido aceito'), 'primary')}${ib('x', 'Recusar', toast('Pedido recusado'), 'sm')}</div>`).join('')}</div>`));

def('ep15f08', sheet('ringlight-rosa', `
  <h2>Compartilhar perfil</h2>
  <div class="linkbox"><span>clozzy.app/@lara</span>${ib('copy', 'Copiar', toast('Link copiado'))}</div>
  <div class="apps">${[['chat', 'Direct', 'ep03f01'], ['image', 'Story', 'ep17f05'], ['link', 'Copiar', ''], ['more', 'Mais', '']].map(([i, t, f]) => `<button${f ? go(f) : toast('Link copiado')}><span>${ico(i)}</span>${t}</button>`).join('')}</div>
  ${btn('Compartilhar', toast('Escolha para onde enviar'), 'primary', 'share')}`, { blur: true }), 'photo');

/* ================= EP16 · feed ================= */
const post = (k, img, text, o = {}) => `<article class="post"><header><button class="who"${go('ep15f01')}>${av(k, 36)}<span><b>${PEOPLE[k][1]}</b><small>${o.when || '2 h'}</small></span></button>${ib('more', 'Mais', go('ep26f01'), 'sm')}</header>
  <div class="media">${ph(img, '', o.pos)}</div>
  <div class="acts"><button data-like="1" class="${o.liked ? 'on' : ''}"${go(o.likeGo)} aria-label="Curtir">${ico('heart')}</button><button${go('ep16f07')} aria-label="Comentar">${ico('chat')}</button><button${go('ep03f02')} aria-label="Enviar">${ico('send')}</button><span class="sp"></span><button data-like="1" class="${o.saved ? 'on save' : 'save'}"${go(o.saveGo)} aria-label="Salvar">${ico('save')}</button></div>
  <p><b>${o.likes || '842'} curtidas</b></p><p><b>${PEOPLE[k][1]}</b> ${text}</p></article>`;

def('ep16f01', brandTop(ib('plus', 'Publicar', go('pubf01')) + ib('bell', 'Notificações', go('ep05f01'), 'dot')) + body(`
  <div class="stories"><button${go('ep17f05')}><span class="av add" style="--s:62px">${ico('plus')}</span>seu story</button>${[['lara', 'close'], ['bia', 'story'], ['duda', 'story'], ['mel', 'story'], ['ju', 'story']].map(([k, r]) => `<button${go('ep17f01')}>${av(k, 62, r)}${PEOPLE[k][1]}</button>`).join('')}</div>
  ${post('bia', 'danca-janela', 'ensaio na janela, quem entra comigo?', { pos: '50% 30%', likeGo: 'ep16f06', saveGo: 'ep16f08' })}
  ${post('mel', 'make-paleta', 'a paleta da semana', { when: '5 h' })}`, 'nopad') + tabs('Shorts'));

const pick = (t, n, cells, next, o = {}) => head(t, { close: n === 1, right: `<span class="stepno">${n}/4</span>` }) + body(`${steps(n)}${cells}`, 'publish') + dock(o.dock || btn(o.cta || 'Próximo', go(next), 'primary'));
const gallery = (imgs, sel = [0]) => grid(imgs.map((f, i) => tile(f, { pick: true, sel: sel.includes(i), video: i % 4 === 2 ? '0:15' : '' })), 'g3 tight');
const sources = (items) => `<div class="sources">${items.map(([i, t]) => `<button data-radio>${ico(i)}${t}</button>`).join('')}</div>`;
const ROLL = ['amigas-cafe', 'make-sorriso', 'danca-tripe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'espelho-casaco', 'make-mesa', 'selfie-sueter'];

def('pubf01', pick('Nova foto', 1, chips([['Foto'], ['Vídeo', 'ep16f02']], 0, 'seg') + sources([['image', 'Galeria'], ['camera', 'Câmera']]) + grid(ROLL.map((f, i) => tile(f, { pick: true, sel: i === 0 })), 'g3 tight'), 'pubf02'));
def('pubf02', pick('Editar', 2, `<div class="preview">${ph('amigas-cafe')}<span class="cropgrid"></span></div>${chips(['Original', 'Cortar', 'Filtro'], 0, 'center')}<div class="fx">${['original', 'quente', 'frio', 'p&b', 'claro'].map((f, i) => `<button class="f${i}${i ? '' : ' on'}" data-radio>${ph('amigas-cafe')}<span>${f}</span></button>`).join('')}</div>`, 'pubf03'));
def('pubf03', pick('Legenda', 3, `<div class="capt"><span class="thumb lg">${ph('amigas-cafe')}</span><textarea placeholder="escreva uma legenda…">café de sábado com as meninas</textarea></div>${list([{ i: 'users', t: 'Marcar pessoas', right: '<span class="meta">@duda</span>' }, { i: 'tag', t: 'Tags', right: '<span class="meta">#café #sábado</span>' }, { i: 'globe', t: 'Quem vê', right: '<span class="meta">Público</span>' }])}`, 'pubf04'));
def('pubf04', pick('Revisar', 4, `<div class="preview">${ph('amigas-cafe')}</div><p class="caption"><b>voce</b> café de sábado com as meninas <span>#café</span></p>${note('shield', 'A capa pública mostra só conteúdo livre.')}`, 'ep16f01', { dock: btn('Publicar', go('ep16f01') + toast('Publicado'), 'primary') }));

def('ep16f06', body(`<div class="feedfull">${post('bia', 'danca-janela', 'ensaio na janela, quem entra comigo?', { pos: '50% 30%', liked: true, likes: '843' })}<span class="bigheart">${ico('heart')}</span></div>`, 'nopad') + tabs('Shorts'));

const comment = (k, t, h, likes = 0) => `<div class="comment">${av(k, 34)}<div><p><b>${PEOPLE[k][1]}</b> ${t}</p><small>${h} · responder${likes ? ` · ${likes} curtidas` : ''}</small></div><button data-like="1" aria-label="Curtir">${ico('heart')}</button></div>`;
const commentBar = (send = 'ep16f07') => `<div class="composer">${av('voce', 34)}<div class="inp pill"><input placeholder="comentar…"></div>${ib('send', 'Enviar', toast('Comentário enviado'), 'primary')}</div>`;

def('ep16f07', head('Comentários') + body(`${comment('duda', 'amei a luz dessa janela', '1 h', 12)}${comment('mel', 'passa o passo a passo!', '58 min', 4)}${comment('ju', 'legal demais 👏', '40 min')}${comment('nina', 'quando é o próximo?', '12 min')}`) + commentBar());

def('ep16f08', head('Feed') + body(`<div class="feedfull">${post('bia', 'danca-janela', 'ensaio na janela, quem entra comigo?', { pos: '50% 30%', saved: true })}</div><div class="toastfix">${ico('check')}Salvo na sua coleção</div>`, 'nopad'));

/* ================= EP17 · stories ================= */
const storyTop = (k, when, o = {}) => `<div class="story-top"><div class="segs">${[100, 45, 0].map((w) => `<i><b style="width:${w}%"></b></i>`).join('')}</div><div class="line">${tagPerson(k, when)}${o.seal ? sealClose() : ''}<span class="sp"></span>${ib('x', 'Fechar', go('ep16f01'), 'on-photo')}</div></div>`;
const storyReply = (liked = false) => `<div class="story-reply"><button class="inp pill"${go('ep17f03')}>enviar mensagem…</button><button class="ib on-photo${liked ? ' liked' : ''}" data-like="1" aria-label="Curtir"${go(liked ? '' : 'ep17f02')}>${ico('heart')}</button>${ib('smile', 'Reagir', go('ep17f04'), 'on-photo')}</div>`;

def('ep17f01', full('neon-selfie', storyTop('duda', '2 h') + `<div class="story-tools">${chips([['Público'], ['Close']], 0, 'seg')}${btn('Publicar', go('ep17f05'), 'primary sm', 'plus')}</div><p class="bubble">bastidor do<br>ensaio de hoje</p>` + storyReply()), 'photo');
def('ep17f02', full('neon-selfie', storyTop('duda', '2 h') + `<span class="bigheart">${ico('heart')}</span><p class="plate center">Você curtiu</p>` + storyReply(true)), 'photo');
def('ep17f03', full('neon-selfie', storyTop('duda', '2 h') + `<span class="sp"></span><div class="story-msg">${msg('que música é essa?', true)}</div><div class="composer on-photo"><div class="inp pill"><input value="me passa o nome?"></div>${ib('send', 'Enviar', go('ep17f01') + toast('Enviada no Direct'), 'primary')}</div>`), 'photo');
def('ep17f04', full('neon-selfie', storyTop('duda', '2 h') + `<span class="sp"></span><div class="reacts">${['😂', '🔥', '😍', '👏', '😮', '🥹'].map((e) => `<button${toast('Reação enviada')}>${e}</button>`).join('')}</div>` + storyReply()), 'photo');

def('ep17f05', pick('Novo story', 1, sources([['image', 'Foto'], ['video', 'Vídeo'], ['camera', 'Câmera'], ['type', 'Texto']]) + gallery(['amigas-selfie', 'danca-janela', 'ringlight-neon', 'espelho-ruiva', 'selfie-perto', 'vlog-tripe', 'make-ringlight', 'compras-selfie', 'neon-selfie'], [8]), 'ep17f06'));
def('ep17f06', pick('Editar', 2, `<div class="preview tall">${ph('neon-selfie')}<span class="bubble in">ensaio de hoje</span></div><div class="tools">${[['image', 'Filtro'], ['sticker', 'Figura'], ['music', 'Música'], ['type', 'Texto']].map(([i, t]) => `<button data-radio>${ico(i)}${t}</button>`).join('')}</div>`, 'ep17f07'));
def('ep17f07', pick('Quem vê', 3, `${list([
  { i: 'globe', t: 'Público', s: 'todo mundo', rd: true },
  { lead: `<span class="lead">${star()}</span>`, t: 'Close friends', s: 'só quem entrou no seu close', rd: false },
  { i: 'users', t: 'Uma lista', s: 'escolha quem', rd: false },
])}${note('clock', 'Stories somem em 24 h. Dá para guardar em Destaques.')}`, 'ep17f08'));
def('ep17f08', pick('Enviar', 4, `<div class="preview tall">${ph('neon-selfie')}<span class="bubble in">ensaio de hoje</span></div>${card(`<div class="kv"><span>quem vê</span><b>Público</b></div><div class="kv"><span>some em</span><b>24 horas</b></div>`)}`, 'ep17f01', { dock: btn('Publicar story', go('ep17f01') + toast('Story no ar'), 'primary') }));

/* ================= EP18 · destaques ================= */
def('ep18f01', head('Destaques', { right: ib('plus', 'Novo destaque', go('ep18f02')) }) + body(`
  <div class="hls">${hl('amigas-cafe', 'viagens')}${hl('vlog-tripe', 'bastidores')}${hl('make-paleta', 'make')}<button class="hl"${go('ep18f02')}><span class="ringg add">${ico('plus')}</span>novo</button></div>
  ${hint('Stories guardados continuam no seu perfil depois das 24 h.')}
  ${list([
    { img: 'amigas-cafe', t: 'viagens', s: '5 stories', go: 'ep18f03' },
    { img: 'vlog-tripe', t: 'bastidores', s: '8 stories', go: 'ep18f03' },
    { img: 'make-paleta', t: 'make', s: '3 stories', go: 'ep18f05' },
  ])}`));

def('ep18f02', head('Novo destaque', { close: true }) + body(`
  ${field('Nome', 'viagens', 'ex.: viagens')}
  <h3>Escolha os stories</h3>
  ${grid(['amigas-cafe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'danca-janela', 'amigas-video'].map((f, i) => tile(f, { pick: true, sel: i === 0 || i === 2, cls: 'story' })), 'g3 tight')}`) + dock(btn('Criar destaque', go('ep18f01') + toast('Destaque criado'), 'primary')));

def('ep18f03', head('Capa do destaque') + body(`
  <div class="avatar-edit"><span class="ringg xl">${ph('amigas-cafe')}</span></div>
  <div class="frames">${['amigas-cafe', 'selfie-chapeu', 'amigas-selfie', 'compras-selfie', 'amigas-video'].map((f, i) => `<button class="${i ? '' : 'on'}" data-radio>${ph(f)}</button>`).join('')}</div>
  <div class="two">${btn('Escolher frame', toast('Arraste para escolher'), 'sec', 'crop')}${btn('Enviar foto', toast('Galeria aberta'), 'sec', 'upload')}</div>`, 'center') + dock(btn('Salvar capa', go('ep18f01') + toast('Capa salva'), 'primary') + btn('Remover stories', go('ep18f05'), 'text')));

def('ep18f04', full('amigas-cafe', `<div class="story-top"><div class="segs">${[100, 0, 0, 0, 0].map((w, i) => `<i><b style="width:${i === 0 ? 70 : w}%"></b></i>`).join('')}</div><div class="line">${tagPerson('lara', 'viagens · 1/5', 'ep15f01')}<span class="sp"></span>${ib('x', 'Fechar', ' data-back', 'on-photo')}</div></div><p class="bubble">parada pro café<br>na estrada</p>` + storyReply(), { pos: '40% 50%' }), 'photo');

def('ep18f05', sheet('amigas-cafe', `
  <div class="aviso"><span class="ringg">${ph('amigas-cafe')}</span><h2>Remover do destaque?</h2><p>O story sai de “viagens”.</p></div>
  ${btn('Remover story', go('ep18f01') + toast('Story removido'), 'primary')}${btn('Apagar o destaque inteiro', go('ep18f01') + toast('Destaque apagado'), 'ghost')}${btn('Cancelar', ' data-back', 'text')}`, { blur: true }), 'photo');

/* ================= EP19 · shorts públicos ================= */
const shortTop = () => `<div class="short-top">${brand('logo-estrela-preto-transparente', 'logo')}<span class="sp"></span>${chips([['Para você'], ['Feed', 'ep16f01']], 0, 'seg')}${ib('plus', 'Publicar short', go('ep19f05'), 'on-photo')}</div>`;
const shortBase = (k, text, o = {}) => `${side([['heart', o.likes || '1,2 mil', o.liked ? '' : 'ep19f02', o.liked], ['chat', '86', 'ep19f03'], ['save', 'salvar', o.saved ? '' : 'ep19f04', o.saved], ['share', 'enviar', 'ep15f08']])}<div class="short-info">${tagPerson(k, 'Curitiba')}<p>${text}</p><button class="followpill"${toast('Seguindo')}>Seguir</button></div>`;

def('ep19f01', full('danca-tripe', shortTop() + shortBase('bia', 'coreô nova, repara no refrão'), { cls: 'short' }) + tabs('Shorts'), 'photo shorts');
def('ep19f02', full('danca-tripe', shortTop() + `<span class="bigheart">${ico('heart')}</span>` + shortBase('bia', 'coreô nova, repara no refrão', { liked: true, likes: '1,2 mil' }), { cls: 'short' }) + tabs('Shorts'), 'photo shorts');

def('ep19f03', sheet('danca-tripe', `
  <h2>86 comentários</h2>
  <div class="comments">${comment('duda', 'o refrão ficou perfeito', '1 h', 24)}${comment('mel', 'faz tutorial lento?', '40 min', 8)}${comment('nina', 'tentei e caí kkkk', '12 min', 3)}</div>
  ${commentBar()}`, { top: shortTop() }), 'photo');

def('ep19f04', full('danca-tripe', shortTop() + shortBase('bia', 'coreô nova, repara no refrão', { saved: true }) + `<div class="toastfix">${ico('check')}Salvo na sua coleção</div>`, { cls: 'short' }) + tabs('Shorts'), 'photo shorts');

def('ep19f05', pick('Novo short', 1, sources([['image', 'Galeria'], ['camera', 'Gravar']]) + grid(['danca-tripe', 'danca-janela', 'vlog-tripe', 'espelho-ruiva', 'neon-selfie', 'make-sorriso', 'tripe-arara', 'selfie-perto', 'amigas-video'].map((f, i) => tile(f, { pick: true, sel: i === 0, video: ['0:15', '0:31', '1:02', '0:09'][i % 4], cls: 'story' })), 'g3 tight'), 'ep19f06'));
def('ep19f06', pick('Cortar', 2, `<div class="preview tall">${ph('danca-tripe')}<span class="playbig">${ico('play')}</span></div><div class="trim">${Array.from({ length: 8 }, () => ph('danca-tripe')).join('')}<span class="win"></span></div><div class="trim-t"><span>0:00</span><b>15 s</b><span>0:15</span></div>`, 'ep19f07', { dock: `<div class="two">${btn('Voltar', ' data-back', 'sec')}${btn('Próximo', go('ep19f07'), 'primary')}</div>` }));
def('ep19f07', pick('Capa', 3, `<div class="preview tall">${ph('danca-tripe', '', '50% 20%')}</div><div class="frames">${['20%', '35%', '50%', '65%', '80%'].map((p, i) => `<button class="${i ? '' : 'on'}" data-radio>${ph('danca-tripe', '', '50% ' + p)}</button>`).join('')}</div>${chips(['Frame do vídeo', 'Enviar imagem'], 0, 'center')}`, 'ep19f08'));
def('ep19f08', pick('Legenda', 4, `<div class="capt"><span class="thumb lg tall">${ph('danca-tripe')}</span><textarea placeholder="escreva a legenda…">coreô nova, repara no refrão</textarea></div>${list([{ i: 'user', t: 'Abrir meu perfil pelo short', sw: true }, { i: 'chat', t: 'Permitir comentários', sw: true }])}${note('shield', 'Shorts públicos aceitam só conteúdo livre.')}`, 'ep19f01', { dock: btn('Publicar', go('ep19f01') + toast('Short publicado'), 'primary') }));

/* ================= EP20 · explorar ================= */
/* enquadramento no card: [posição da foto, zoom no rosto] */
const FOCO = { duda: ['50% 12%', 1.15], mel: ['50% 10%', 1.1], ju: ['50% 78%', 1.7, '55% 42%'], bia: ['50% 28%', 1.7, '55% 32%'], tati: ['30% 50%'], lara: ['85% 50%'], nina: ['50% 5%'] };
const shot = (k) => { const [p, z, o] = FOCO[k]; return `<img class="ph" src="${A}img/${PEOPLE[k][2]}.jpg" alt="" loading="lazy" style="object-position:${p}${z ? `;transform:scale(${z});transform-origin:${o || '50% 35%'}` : ''}">`; };
const person = (k, f = 'ep15f01') => `<button class="pcard person" data-on="${isOn(k)}"${go(f)}>${shot(k)}<span class="presence">${dot(k)}${isOn(k) ? 'online agora' : 'offline'}</span><span class="plate"><b>${PEOPLE[k][0]}</b><small>@${PEOPLE[k][1]}</small></span></button>`;
const searchBar = (v = '', attrs = '') => `<label class="search"${attrs}>${ico('search')}<input placeholder="nome ou @" value="${v}"></label>`;

def('ep20f01', brandTop() + body(`
  ${searchBar('', go('ep20f02'))}
  ${chips([['Tudo'], ['Dança', 'ep20f03'], ['Make'], ['Moda'], ['Viagem']])}
  <div class="pgrid">${person('duda')}${person('mel')}${person('ju')}${person('bia')}${person('tati')}${person('lara')}</div>`) + tabs('Explorar'));

def('ep20f02', head('Pesquisar') + body(`
  ${searchBar('ma')}
  ${list([{ av: 'lara', presence: true, t: 'Mariana Alves', s: '@marina · online', go: 'ep15f01' }, { av: 'mel', presence: true, t: 'Mel Costa', s: '@mel · offline', go: 'ep15f02' }, { av: 'ju', presence: true, t: 'Maju Reis', s: '@majureis · offline', go: 'ep15f01' }])}
  <div class="limit">${ico('lock')}<b>Você chegou ao limite de buscas</b><span>Complete sua conta para continuar procurando.</span>${btn('Completar conta', go('ep21f01'), 'primary sm')}</div>`));

def('ep20f03', head('Filtrar') + body(`
  <h3>Categorias</h3>
  ${chips(['Dança', 'Música', 'Make', 'Moda', 'Viagem', 'Games', 'Humor'], 0, 'wrap')}
  <h3>24 pessoas em Dança</h3>
  <div class="pgrid">${person('bia')}${person('duda')}${person('ju')}${person('nina')}</div>`) + dock(btn('Aplicar filtro', go('ep20f01'), 'primary')) + tabs('Explorar'));

/* ================= EP21 · completar cadastro ================= */
def('ep21f01', head('Completar cadastro', { right: '<span class="stepno">1/4</span>' }) + body(`
  ${steps(1)}${title('Como te chamam?', 'Sua conta já existe. Isto só deixa ela mais sua.')}
  ${field('Nome', 'Rafa Carvalho', 'seu nome')}${field('@ do perfil', 'voce', '@voce', `<span class="okmark">${ico('check')}</span>`)}`) + dock(btn('Continuar', go('ep21f07'), 'primary')));

def('ep21f02', head('Sua conta') + body(`
  <div class="profile-card">${av('voce', 64)}<span><b>@voce</b><small>conta ativa</small></span></div>
  ${list([
    { t: 'Identificador', right: '<span class="meta mono">a1b2c3d4…</span>', toast: 'Copiado' },
    { t: 'E-mail', right: '<span class="meta">opcional</span>', go: 'ep21f04' },
    { t: 'Telefone', right: '<span class="meta">—</span>' },
    { t: 'Senha', right: '<span class="meta">opcional</span>', go: 'ep21f06' },
  ])}`) + dock(btn('Editar dados', go('ep21f03'), 'primary', 'edit')));

def('ep21f03', head('Editar dados') + body(`${field('Nome', 'Rafa Carvalho')}${field('@ do perfil', 'voce')}${area('Bio', 'café, dança e conversa boa', 'conte algo sobre você')}`) + dock(btn('Salvar', go('ep21f02') + toast('Dados salvos'), 'primary')));
def('ep21f04', head('Vincular e-mail') + body(`${title('Não perca sua conta', 'Opcional. Com e-mail você entra em outro aparelho.')}${field('E-mail', '', 'seu@email.com')}`) + dock(btn('Enviar código', go('ep21f05'), 'primary', 'mail')));
def('ep21f05', head('Confirmar e-mail') + body(`${title('Confere seu e-mail', 'Mandamos 6 números para rafa@email.com.')}<div class="code">${['4', '8', '1', '', '', ''].map((d, i) => `<i class="${i === 3 ? 'cur' : ''}">${d}</i>`).join('')}</div>${note('mail', 'Código enviado.')}`) + dock(btn('Confirmar', go('ep21f02') + toast('E-mail confirmado'), 'primary') + btn('Reenviar código', toast('Código reenviado'), 'text')));
def('ep21f06', head('Senha') + body(`${title('Crie uma senha', 'Opcional, além do acesso por este aparelho.')}<label class="field"><span>Nova senha</span><div class="inp"><input type="password" value="clozzy2026">${ib('eye', 'Mostrar', '', 'sm')}</div></label><label class="field"><span>Confirmar senha</span><div class="inp"><input type="password" value="clozzy2026"></div></label><p class="hint ok">${ico('check')}8 caracteres ou mais</p>`) + dock(btn('Salvar', go('ep21f02') + toast('Senha salva'), 'primary')));
def('ep21f07', head('Termos', { right: '<span class="stepno">2/4</span>' }) + body(`${steps(2)}
  <div class="terms"><h3>Termos de uso e Privacidade</h3><p>O Clozzy é para maiores de 18 anos. Na área pública só entra conteúdo livre.</p><p>O que é do close fica entre quem entrou. Copiar, gravar ou repassar não é permitido.</p><p>Seus dados são tratados conforme a LGPD. Você pode pedir cópia ou exclusão quando quiser.</p></div>
  ${list([{ t: 'Li e aceito', s: 'versão 1.0 · 28/11/2026', cb: true }])}`) + dock(btn('Continuar', go('ep21f08'), 'primary')));
def('ep21f08', body(`<div class="hero-mark">${brand('simbolo-criadora-no-preto-transparente', 'symbol', 'Clozzy')}</div>${title('Seu close,<br>seu preço.', 'Você decide quem entra e recebe no Pix.')}`, 'center') + dock(btn('Abrir meu close', go('ep27f01'), 'primary') + btn('Agora não', go('ep01f02'), 'text')), 'creator');
