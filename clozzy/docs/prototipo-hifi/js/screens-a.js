/* EP01–EP14 · conta, random, direct, like, notificações, mídia no chat, chamadas, salas */
'use strict';

const SCREENS = {};
/* cls: 'pink' (momento) · 'photo' (sempre escuro) · 'creator' */
const def = (id, html, cls = '') => { SCREENS[id] = { html, cls }; };

/* ================= EP01 · conta simplificada ================= */
/* entrada: sessão silenciosa, sem botão; segue sozinha para o Random Call (toque adianta) */
def('ep01f01', `<div class="body center boot" data-auto="ep02f01"${go('ep02f01')} role="button" tabindex="0">
  <div class="hero-mark">${brand('simbolo-preto-transparente', 'symbol', 'Clozzy')}</div>
  ${title('Você já está dentro.', 'Sua conta nasce neste aparelho, sem cadastro.')}
  <p class="booting" role="status"><i></i>Abrindo o Random Call…</p>
</div>`);

def('ep01f02', head('Configurações', { backTo: 'ep02f02', right: ib('bell', 'Notificações', go('ep05f01'), 'dot') }) + body(`
  <div class="profile-card"><button class="photo-btn" aria-label="Trocar foto"${go('ep01f03')}>${av('voce', 64, 'story')}</button><span>${nameInput('myname')}<span class="loc">${ico('pin')}${CITY.voce}</span></span></div>
  ${list([
    { i: 'user', t: 'Alterar nome', go: 'ep01f04' },
    { i: 'camera', t: 'Foto de perfil', go: 'ep01f03' },
    { i: 'theme', t: 'Tema', go: 'ep01f05' },
    { i: 'edit', t: 'Completar cadastro', s: 'recupere a conta em outro aparelho', go: 'ep21f01' },
    { i: 'card', t: 'Cartão de autenticação', go: 'ep01f06' },
    { i: 'bell', t: 'Notificações', go: 'ep05f11' },
    { i: 'link', t: 'Clozzy Link', go: 'ep28f02' },
    { i: 'lock', t: 'Privacidade do perfil', go: 'ep15f03' },
    { i: 'star', t: 'Destaques', go: 'ep18f01' },
    { i: 'award', t: 'Seu progresso', go: 'ep29f01' },
    { i: 'wallet', t: 'Afiliados', go: 'ep30f01' },
    { i: 'shield', t: 'Ajuda e privacidade', go: 'ep25f01' },
    { i: 'flag', t: 'Denunciados', go: 'ep02f07' },
    { i: 'out', t: 'Sair', go: 'ep01f08' },
  ])}`) + tabs('Configurações'));

def('ep01f03', head('Foto de perfil') + body(`
  <div class="avatar-edit">${av('voce', 184)}</div>
  ${hint('É ela que aparece para quem você puxa assunto.')}
  <div class="two">${btn('Galeria', toast('Galeria aberta'), 'sec', 'image')}${btn('Câmera', toast('Câmera aberta'), 'sec', 'camera')}</div>
`, 'center') + dock(btn('Salvar foto', toast('Foto atualizada'), 'primary') + btn('Remover foto', toast('Foto removida'), 'text')));

def('ep01f04', head('Alterar nome') + body(`
  <label class="field"><span>Nome</span><div class="inp">${nameInput()}</div></label>
  ${hint('É o nome que aparece para quem você puxa assunto. Sem um nome, fica “Sem nome”.')}`) + dock(btn('Salvar nome', go('ep01f02') + toast('Nome atualizado'), 'primary')));

/* tema do app: a escolha vale na hora e fica salva (a marcação vem de js/epic.js) */
const themeRow = (id, t, s) => `<div class="row" data-settheme="${id}" role="button" tabindex="0"><span class="lead">${ico('theme')}</span><span class="tx"><b>${t}</b><small>${s}</small></span>${radio(false)}</div>`;
def('ep01f05', head('Tema') + body(`
  <div class="list">${themeRow('preto', 'Escuro', 'padrão')}${themeRow('branco-preto', 'Claro', 'fundo branco')}</div>
  ${hint('Vale neste aparelho. A chamada fica sempre escura.')}`));

def('ep01f06', head('Cartão de autenticação') + body(`
  <div class="badge">
    ${brand('logo-estrela-preto-transparente', 'logo')}
    ${av('voce', 104, 'story')}
    <h2>@voce</h2>
    <p>conta ativa · a1b2c3d4</p>
    ${qr(11)}
    <small>mostre para entrar com sua conta</small>
  </div>`, 'center') + dock(btn('Baixar cartão', toast('Cartão salvo nas fotos'), 'primary', 'download') + btn('Compartilhar', go('ep15f08'), 'sec', 'share')));

def('ep01f07', head('Entrar com crachá') + body(`
  <div class="scan">${ico('camera')}<p>aponte para o QR do crachá</p></div>
  <p class="hint mid">a sessão fica vinculada ao uuid desta conta</p>`) + dock(btn('Usar câmera', toast('Câmera aberta'), 'primary', 'camera') + btn('Digitar código', toast('Digite o código do crachá'), 'ghost')));

def('ep01f08', head('Sair') + body(`
  ${title('Vai sair deste aparelho?', 'Sem e-mail vinculado, uma conta nova pode ser criada na próxima abertura.')}
  ${note('mail', 'Vincule um e-mail antes e não perca nada.')}
  ${list([{ i: 'mail', t: 'Vincular e-mail', go: 'ep21f04' }])}`) + dock(btn('Sair deste aparelho', toast('Você saiu'), 'primary') + btn('Desativar conta', toast('Conta desativada'), 'ghost') + btn('Excluir conta', toast('Pedido de exclusão enviado'), 'text')));

/* ================= EP02 · random call ================= */

const medal = (i, v = '') => `<span class="medal ${v}">${ico(i)}</span>`;

/* entrada: a chamada já aparece montada (vídeo preto atrás do parceiro); a caixa pede câmera e microfone */
/* caixa dentro do vídeo do parceiro (não é modal): fica sobre a área preta, sem cobrir a tela */
const permModal = () => `<div class="perm" role="group" aria-label="Libere câmera e microfone"><div class="perm-card">
  <h2>libere câmera e microfone</h2>
  <p>precisamos disso para abrir sua prévia e te conectar na chamada</p>
  ${list([
    { i: 'camera', t: 'Câmera', cls: 'info', right: mini('Permitir', ' data-allow', 'primary') },
    { i: 'mic', t: 'Microfone', cls: 'info', right: mini('Permitir', ' data-allow', 'primary') },
  ])}
  <div class="two">${btn('Agora não', toast('Sem liberar, a chamada não começa'), 'sec')}${btn('Continuar', go('ep02f02'), 'primary')}</div>
  <p class="hint">sem liberar, a chamada não começa</p>
</div></div>`;

/* barra de texto da chamada: anexar, escrever e enviar; no ep02f04, escrever e o botão Enviar */
const callInput = (send) => `<div class="composer">${ib('plus', 'Anexar', go('ep06f02'), 'solid')}<div class="inp pill"><input placeholder="mensagem…" aria-label="Mensagem"></div>${ib('send', 'Enviar', go(send), 'primary')}</div>`;
const callReply = (send) => `<div class="composer reply"><div class="inp pill"><input placeholder="escrever…" aria-label="Mensagem"></div>${mini('Enviar', go(send), 'primary')}</div>`;

/* o que cada tela da chamada mostra (celular e web) */
const CALLS = {
  ep02f01: { title: 'Random Call', msgs: '', note: 'as mensagens aparecem aqui depois de liberar', input: callInput('ep02f04') },
  ep02f02: { title: 'Random Call', msgs: '', note: 'As mensagens ficam só nesta chamada.', next: 'ep02f03', input: callInput('ep02f04') },
  ep02f03: { title: 'random · @anajulia', msgs: msg('oi', false) + msg('e aí', true), note: 'O vídeo da ligação não fica salvo na conversa.', next: 'ep02f02', input: callInput('ep02f04') },
  ep02f04: { title: 'random · @anajulia', msgs: msg('e aí', false), note: 'A mensagem fica nesta chamada. A ligação continua.', next: 'ep02f02', input: callReply('ep02f03') },
};
CALLS.ep02f05 = CALLS.ep02f03; /* o ep02f03 com o menu do + aberto (só muda no celular) */

/* câmeras sem foto, só fundo preto: parceiro e você em PiP arrastável; na entrada, só a caixa de permissão */
const callVideo = (entry) => (entry
  ? `<div class="rv"><div class="rv-a" style="background:#000">${permModal()}</div></div>`
  : `<div class="rv"><div class="rv-a" style="background:#000"><span class="live"><em class="rdot"></em><time data-calltime>00:42</time></span><span class="nm handle">@anajulia</span></div><div class="rv-me" data-pip title="Arraste para mover; puxe o canto para mudar o tamanho" style="background:#000"><span>você</span><i data-grip aria-hidden="true"></i></div></div>`);
/* RN-14: Denunciar longe, Pular à mão; Stop é o telefone vermelho e vira Voltar verde */
const callBar = (next, v) => `<div class="callbar">${btn('Denunciar', ' data-report', `${v} report`, 'flag')}${btn('Stop', ' data-call-stop data-stop-icon="phone"', `${v} stop`, 'phone')}${btn('Pular', go(next) + toast('Nova pessoa na chamada'), v, 'skip')}</div>`;

/* em cima, no centro: quem encontrar */
const modeSwitch = `<div class="modes" role="group" aria-label="quem encontrar"><button class="on" data-radio>Random Call</button><button data-radio>Pessoas próximas</button></div>`;

/* RN-16: a conta no canto de cima, à direita, acima do seu quadro */
const callAccount = `<button class="rv-account" aria-label="Configurações"${go('ep01f02')}>${ico('user')}</button>`;

/* RN-15: o toque tira a foto (com som) e mostra a foto antes de denunciar */
const reportModal = () => `<div class="rpt" hidden><div class="rpt-card" role="dialog" aria-label="Denunciar esta pessoa?">
  <h2>Denunciar esta pessoa?</h2>
  <p>A chamada acaba agora e vocês não se encontram de novo.</p>
  <div class="rpt-foto">${ph(PEOPLE.bia[2], '', '76% 40%')}</div>
  ${btn('denunciar', ' data-report-close' + toast('Denúncia enviada'), 'primary')}${btn('cancelar', ' data-report-close', 'sec')}
</div></div>`;

/* celular: o + é um menu; as opções sobem em bolas (por ora, foto) e ele vira × */
const plusMenu = (open) => `<details class="plusmenu"${open ? ' open' : ''}><summary class="ib solid" aria-label="Menu">${ico('plus')}</summary><div class="bubbles">${[['Foto', 'camera', 'ep06f02']].map(([t, i, f]) => `<button${go(f)}>${ico(i)}<span>${t}</span></button>`).join('')}</div></details>`;

/* controles da chamada no celular, como na Videochamada: mudo e câmera ligam e desligam; pular troca de pessoa; desligar pausa e vira o botão verde de ligar, que volta ao Random Call */
const twoIcons = (i, off, label) => `<button class="call" data-toggle aria-label="${label}">${ico(i)}${ico(off)}<span>${label}</span></button>`;
const callControls = (next) => `<div class="calls"><button class="call report" data-report aria-label="Denunciar">${ico('flag')}<span>denunciar</span></button><button class="call" aria-label="inverter">${ico('shuffle')}<span>inverter</span></button>${twoIcons('video', 'videooff', 'câmera')}${twoIcons('mic', 'micoff', 'mudo')}<button class="call end" data-call-stop data-stop-icon="phone" data-stop-label="desligar" data-play-label="voltar" aria-label="desligar">${ico('phone')}<span>desligar</span></button><button class="call"${go(next)}${toast('Nova pessoa na chamada')} data-call-next aria-label="pular">${ico('skip')}<span>pular</span></button></div>`;

/* celular: como nas Lives. Vídeo na tela toda; em cima a pessoa e o tempo no meio; Configurações e Denunciar na coluna de controles; embaixo a conversa e a mesma caixa */
const CALL_CHAT = { ep02f03: [['Ana Júlia', 'oi'], ['Você', 'e aí']], ep02f04: [['Ana Júlia', 'e aí']] };
CALL_CHAT.ep02f05 = CALL_CHAT.ep02f03;
const call2 = (id) => {
  const entry = id === 'ep02f01'; /* permissão: a chamada atrás, a minha câmera preta e o tempo parado */
  /* simulação da ligação: imagem no vídeo dela e no seu quadro (a web segue com as câmeras pretas) */
  const video = callVideo(false)
    .replace('<div class="rv-a" style="background:#000">', entry ? '<div class="rv-a" style="background:#000">' : `<div class="rv-a">${ph(PEOPLE.bia[2], '', '76% 50%')}`)
    .replace('<span>você</span>', `${entry ? '' : ph(PEOPLE.voce[2], '', '50% 25%')}<span>você</span>`);
  /* a sua vai à direita, sem nome */
  const chat = (CALL_CHAT[id] || []).map(([n, t]) => (n === 'Você' ? `<p class="lmsg me">${t}</p>` : `<p class="lmsg"><b>${n}</b> ${t}</p>`)).join('');
  const input = `<div class="composer">${plusMenu(id === 'ep02f05')}<div class="inp pill"><input placeholder="mensagem" aria-label="Mensagem">${ib('smile', 'Emoji', go('ep09f01'), 'sm')}${ib('mic', 'Áudio', go('ep08f01'), 'sm')}</div>${ib('send', 'Enviar', go(id === 'ep02f04' ? 'ep02f03' : 'ep02f04'), 'on-photo')}</div>`;
  return body(`${video}${modeSwitch}${callAccount}
  <div class="rvtop">${entry ? `<div class="tag"><span class="av anon" style="--s:26px">${ico('user')}</span><span><b>Aguardando</b><small>ninguém ainda</small></span></div>` : `<button class="tag"${go('ep15f01')}>${av('bia', 26)}<span><b>${PEOPLE.bia[0]}</b><small>${ico('pin')}${CITY.bia}</small></span></button>`}
    <span class="clock"><em class="rdot"></em>${entry ? '<time>00:00</time>' : '<time data-calltime>00:42</time>'}</span></div>
  <div class="rvsheet"><div class="lchat">${chat}</div>${input}${callControls(CALLS[id].next || 'ep02f02')}</div>${entry ? permModal() : reportModal()}`, 'nopad rvcall' + (entry ? ' rventry' : ''));
};

['ep02f01', 'ep02f02', 'ep02f03', 'ep02f04', 'ep02f05'].forEach((id) => def(id, call2(id), 'photo'));

/* RN-20: quem você denunciou; remover tira a linha */
const reported = (k, when) => `<div class="row" role="group">${av(k, 56)}<span class="tx"><b>${PEOPLE[k][0]}</b><small>${when}</small></span>${mini('remover', ' data-unreport', 'sec')}</div>`;
def('ep02f07', head('Denunciados', { backTo: 'ep01f02' }) + body(`
  <div class="list">${reported('bia', '01/12/2026, 14:10')}${reported('tati', '30/11/2026, 22:03')}</div>
  ${hint('Quem você denunciar na chamada aparece nesta lista. Ao remover, a foto é apagada e vocês podem se encontrar de novo.')}`));

/* ================= EP03 · direct ================= */
const convo = (k, last, time, o = {}) => ({ av: k, presence: true, size: 54, ring: o.ring || '', t: PEOPLE[k][0], s: last, right: `<span class="meta">${time}${o.n ? '<i class="unread"></i>' : ''}</span>`, go: o.go || 'ep03f02', cls: o.n ? 'new' : '' });

def('ep03f01', head('Direct', { noback: true, right: ib('edit', 'Nova conversa', go('ep20f02')) }) + body(`
  <button class="request"${go('ep03f07')}><span>${ico('mail')}Solicitações</span><b>2</b></button>
  ${list([
    convo('duda', 'danço! de onde você surgiu? 👀', 'agora', { n: true }),
    convo('lara', 'te mandei no privado', '12 min', { n: true, ring: 'close' }),
    convo('bia', 'Áudio · 0:12', '1 h', { go: 'ep08f02' }),
    convo('mel', 'Foto temporária', 'ontem', { go: 'ep06f03' }),
    convo('ju', 'combinado então', 'ontem'),
    convo('nina', 'você: kkkk verdade', 'seg'),
  ])}`) + tabs('Direct'));

def('ep03f02', chatHead('duda') + body(thread(day('hoje') + msg('oi, vi que você também dança', true) + msg('danço! de onde você surgiu? 👀', false) + msg('tô conhecendo gente nova', true) + `<button class="msg them media"${go('ep06f03')}>${ph('danca-janela', '', '50% 25%')}</button>` + msg('olha o ensaio de hoje', false) + msg('muito bom! quero ver o resto', true)), 'chat') + composer({ send: 'ep03f03' }));

def('ep03f03', chatHead('duda') + body(thread(day('hoje') + msg('olha o ensaio de hoje', false) + msg('muito bom! quero ver o resto', true) + `<span class="status">enviada</span>`), 'chat') + composer({ val: 'bora gravar um juntas?', send: 'ep03f04' }));

def('ep03f04', chatHead('duda', { sub: 'digitando…' }) + body(thread(day('hoje') + msg('bora gravar um juntas?', true) + `<span class="status">vista</span>` + day('novas mensagens') + msg('bora!! sábado dá?', false, 'new') + `<div class="msg them typing"><i></i><i></i><i></i></div>`), 'chat') + composer({ send: 'ep03f03' }));

def('ep03f05', head('Solicitação') + body(`
  <div class="req-head">${av('tati', 104, 'story')}<h2>Tati Lima</h2><p>@tati quer te mandar mensagem</p>${mini('Ver perfil', go('ep15f01'))}</div>
  ${thread(msg('oi! vi seu comentário no short, curti', false))}
  ${hint('Se aceitar, a conversa continua neste Direct. Tati só sabe que você viu depois de aceitar.')}`) + dock(`<div class="two">${btn('Recusar', go('ep03f07'), 'sec')}${btn('Aceitar', go('ep03f06'), 'primary')}</div>` + btn('Denunciar ou bloquear', go('ep26f01'), 'text')));

def('ep03f06', chatHead('tati') + body(thread(`<div class="sys">${ico('check')}Solicitação aceita. A conversa fica aqui.</div>` + msg('oi! vi seu comentário no short, curti', false) + msg('oi Tati! aceitei, conta mais', true)), 'chat') + composer({ send: 'ep03f02' }));

def('ep03f07', head('Solicitações') + body(`
  ${hint('Gente que você ainda não conhece. Você decide quem entra.')}
  <div class="list">
    ${[['tati', 'oi! vi seu comentário no short', 'agora'], ['nina', 'você é de Curitiba também?', '1 h'], ['ju', 'amei o vídeo de ontem', '3 h'], ['mel', 'posso te mandar uma coisa?', 'ontem']].map(([k, s, h]) => `<div class="req"${go('ep03f05')} role="button" tabindex="0">${avp(k, 50)}<span class="tx"><b>${PEOPLE[k][0]}</b><small>${s} · ${h}</small></span>${mini('Aceitar', go('ep03f06'), 'primary')}${ib('x', 'Recusar', toast('Solicitação recusada'), 'sm')}</div>`).join('')}
  </div>`));

/* ================= EP04 · random like ================= */
def('ep04f01', head('Random Like', { right: ib('flag', 'Denunciar', go('ep04f03')) }) + body(`
  <div class="like-card">${ph('selfie-chapeu', '', '50% 30%')}<div class="plate"><b>Tati, 21</b><small>viagem, café e foto</small></div></div>
  <div class="like-acts">
    <button class="round"${toast('Próxima pessoa')} aria-label="Pular">${ico('x')}</button>
    <button class="round primary big"${go('ep04f02')} aria-label="Curtir">${ico('heart')}</button>
    <button class="round"${go('ep20f01')} aria-label="Encerrar">${ico('out')}</button>
  </div>
  <div class="like-lbl"><span>pular</span><span>curtir</span><span>encerrar</span></div>
`) + tabs('Random Like'));

def('ep04f02', body(`
  <div class="pair">${av('voce', 128, 'story')}${av('tati', 128, 'story')}</div>
  <h1 class="moment">Vocês se<br>curtiram.</h1>
  <p>Agora é com vocês.</p>
`, 'center') + dock(btn('Mandar mensagem', go('ep03f06'), 'primary') + btn('Continuar conhecendo', go('ep04f01'), 'text')), 'pink');

def('ep04f03', sheet('selfie-chapeu', `
  <h2>O que você quer fazer?</h2>
  ${list([
    { i: 'flag', t: 'Denunciar', s: 'a pessoa não fica sabendo', go: 'ep26f01' },
    { i: 'block', t: 'Bloquear', s: 'vocês não se veem mais', toast: 'Pessoa bloqueada' },
  ])}
  ${btn('Cancelar', ' data-back', 'ghost')}`, { blur: true }), 'photo');

/* ================= EP05 · notificações ================= */
const notif = (o) => ({ ...o, right: `<span class="meta">${o.h}${o.n ? '<i class="unread"></i>' : ''}</span>`, cls: o.n ? 'new' : '' });

def('ep05f01', head('Notificações', { noback: true, right: mini('Limpar', go('ep05f10') + toast('Tudo lido'), 'text') }) + body(`
  ${chips(['Todas', 'Mensagens', 'Pagamentos'])}
  ${list([
    notif({ av: 'duda', t: 'Duda te mandou mensagem', h: 'agora', n: true, go: 'ep05f02' }),
    notif({ i: 'video', t: 'Duda te ligou por vídeo', h: '3 min', n: true, go: 'ep12f02' }),
    notif({ i: 'phone', t: 'Duda te ligou', h: '5 min', n: true, go: 'ep13f02' }),
    notif({ av: 'tati', t: 'Tati pediu para te seguir', h: '8 min', n: true, go: 'ep05f03' }),
    notif({ i: 'check', t: 'Pagamento confirmado', s: 'Close', h: '2 h', go: 'ep05f05' }),
    notif({ av: 'lara', ring: 'close', t: 'Seu close está liberado', h: '2 h', go: 'ep05f04' }),
    notif({ i: 'clock', t: 'Seu close vence em 3 dias', h: 'ontem', go: 'ep05f06' }),
    notif({ i: 'lock', t: 'Novidade para você', s: 'a prévia não mostra preço nem mídia', h: 'ontem', go: 'ep05f02' }),
    notif({ i: 'wallet', t: 'Saque em processamento', h: 'seg', go: 'ep05f07' }),
    notif({ i: 'link', t: 'Entrou comissão', h: 'seg', go: 'ep05f08' }),
    notif({ i: 'mega', t: 'Campanha com 7 conversões', h: 'seg', go: 'ep05f09' }),
  ])}`) + tabs('Notificações'));

const aviso = (lead, t, s, acts) => head('Aviso') + body(`<div class="aviso">${lead}<h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`, 'center') + dock(acts);

def('ep05f02', aviso(av('duda', 104, 'story'), 'Duda te mandou<br>mensagem', 'Abra para ler.', btn('Abrir conversa', go('ep03f02'), 'primary')));
def('ep05f03', aviso(av('tati', 104, 'story'), 'Tati pediu para<br>te seguir', 'Seu perfil é privado. Você decide quem entra.', `<div class="two">${btn('Recusar', toast('Pedido recusado'), 'sec')}${btn('Aceitar', toast('Tati agora te segue'), 'primary')}</div>` + btn('Ver todos os pedidos', go('ep15f07'), 'text')));
def('ep05f04', aviso(`<span class="close-badge">${av('lara', 104, 'close')}${star()}</span>`, 'Você está<br>no close.', 'O close da Lara foi liberado.', btn('Abrir close', go('ep18f04'), 'primary')));

def('ep05f05', head('Pagamento') + body(`
  ${chips(['Pago', 'Falhou', 'Expirado'])}
  <div class="aviso">${medal('check', 'ok')}<h2>Pix confirmado</h2><p>Liberado na hora.</p></div>
  ${card(`<div class="kv"><span>item</span><b>Close da Lara</b></div><div class="kv"><span>valor</span><b>R$ 29,90</b></div><div class="kv"><span>quando</span><b>hoje, 14:02</b></div>`)}`) + dock(btn('Ver o conteúdo', go('ep18f04'), 'primary') + btn('Ver status', go('ep23f05'), 'text')));

def('ep05f06', aviso(`<span class="close-badge">${av('lara', 104, 'close')}${star()}</span>`, 'Seu close vence<br>em 3 dias', 'Close da Lara · até 12/12.', btn('Renovar', go('ep23f01'), 'primary') + btn('Agora não', ' data-back', 'text')));

def('ep05f07', head('Saque') + body(`
  <div class="aviso">${medal('wallet')}<h2>Saque processando</h2><p>R$ 200,00 para a sua chave Pix.</p></div>
  <ol class="track"><li class="on"><b>Pedido recebido</b><small>hoje, 10:12</small></li><li class="on"><b>Em processamento</b><small>até 2 dias úteis</small></li><li><b>Pago no Pix</b></li></ol>`) + dock(btn('Ver extrato', go('ep27f06'), 'primary')), 'creator');

def('ep05f08', aviso(medal('link'), 'Entrou comissão', '+ R$ 5,98 por uma venda pelo seu link.', btn('Ver extrato', go('ep30f05'), 'primary')));
def('ep05f09', aviso(medal('mega'), '7 conversões', 'Campanha Close novembro.', btn('Abrir métricas', go('ep31f03'), 'primary')));

def('ep05f10', head('Notificações') + body(`<div class="empty">${medal('bell')}<h2>Nada por aqui ainda</h2><p>Quando alguém te chamar, aparece aqui.</p></div>`, 'center') + dock(btn('Conhecer gente', go('ep20f01'), 'primary')) + tabs('Notificações'));

def('ep05f11', head('Preferências') + body(`
  <h3>Avisar sobre</h3>
  ${list([
    { t: 'Mensagens', sw: true }, { t: 'Pedidos e aceites', sw: true }, { t: 'Pagamentos', sw: true }, { t: 'Vencimentos', sw: true }, { t: 'Saques e vendas', sw: true }, { t: 'Afiliado', sw: false },
  ])}
  <h3>Neste aparelho</h3>
  ${list([{ t: 'Notificações do celular', s: 'sem preço nem mídia na tela bloqueada', sw: true, go: 'ep05f12' }])}`));

def('ep05f12', `<div class="lockscreen"><time>9:41</time><span>sábado, 28 de novembro</span>
  <div class="push">${brand('app-icon-pink-deep', 'appic', '')}<div><b>Clozzy</b><small>tem recado novo pra você 👀</small></div><em>agora</em></div>
  <div class="osdialog"><h2>Clozzy quer enviar notificações</h2><p>Mensagens, pedidos e pagamentos. Você escolhe quais.</p><div class="two">${btn('Não', ' data-back', 'sec')}${btn('Permitir', go('ep05f11'), 'primary')}</div></div></div>`);

/* ================= EP06 · chat fotos ================= */
const sendMedia = (o) => head(o.t, { close: true, right: o.right || '' }) + body(`
  <div class="preview">${ph(o.img, '', o.pos)}${o.video ? `<span class="playbig">${ico('play')}</span><span class="vd">${ico('play')}${o.video}</span>` : ''}${o.badge ? `<span class="plate sm">${ico('timer')}${o.badge}</span>` : ''}</div>
  ${o.opts || ''}
  ${hint(o.hint)}`) + dock(btn(o.cta, go(o.next || 'ep03f02'), 'primary', 'send'));

def('ep06f01', sendMedia({ t: 'Foto temporária', img: 'make-sorriso', badge: 'ver 1 vez', opts: chips(['Ver 1 vez', '10 s', '30 s'], 0, 'center'), hint: 'Some depois de vista. Não fica no fio.', cta: 'Enviar foto temporária', next: 'ep06f03' }));
def('ep06f02', sendMedia({ t: 'Foto', img: 'amigas-selfie', opts: chips([['Foto'], ['Temporária', 'ep06f01'], ['Vídeo', 'ep07f02'], ['Texto', 'ep11f04']], 0, 'center'), hint: 'Fica no fio para vocês dois.', cta: 'Enviar foto' }));

def('ep06f03', chatHead('mel') + body(thread(msg('olha isso', false) + `<button class="msg them temp open"${toast('Abrindo foto')}>${ico('timer')}<span><b>Foto temporária</b><small>toque para ver uma vez</small></span></button>`), 'chat') + `
  <div class="viewer">${ph('make-sorriso')}<div class="viewer-top"><div class="bar"><i style="width:62%"></i></div><span class="plate sm">${ico('timer')}some em 6 s</span>${ib('x', 'Fechar', ' data-back', 'on-photo')}</div></div>`, 'photo');

/* ================= EP07 · chat vídeos ================= */
def('ep07f01', sendMedia({ t: 'Vídeo temporário', img: 'danca-tripe', video: '0:14', badge: 'ver 1 vez', opts: chips(['Ver 1 vez', 'Reprise 1×'], 0, 'center'), hint: 'Some depois de assistido.', cta: 'Enviar vídeo temporário', next: 'ep07f03' }));
def('ep07f02', sendMedia({ t: 'Vídeo', img: 'espelho-ruiva', video: '0:32', pos: '50% 20%', opts: chips([['Fica no Direct'], ['Temporário', 'ep07f01']], 0, 'center'), hint: 'Fica no fio para vocês dois.', cta: 'Enviar vídeo' }));
def('ep07f03', `<div class="viewer solo">${ph('danca-tripe')}<div class="viewer-top"><div class="bar"><i style="width:38%"></i></div><button class="tag"${go('ep03f02')}>${av('mel', 32)}<span><b>@mel</b><small>vídeo temporário</small></span></button>${ib('x', 'Fechar', go('ep03f02'), 'on-photo')}</div><span class="playbig">${ico('pause')}</span><span class="plate bottom">some depois de assistir · 0:05 / 0:14</span></div>`, 'photo');

/* ================= EP08 · chat áudio ================= */
def('ep08f01', chatHead('bia') + body(thread(msg('manda áudio contando', false)), 'chat') + `
  <div class="recorder"><div class="rec-line"><i class="recdot"></i><b>0:07</b>${waves(30, 30)}</div><p>gravando… segure para continuar</p><div class="rec-acts">${ib('trash', 'Cancelar', go('ep03f02'), 'solid')}<button class="round primary big" aria-label="Gravar">${ico('mic')}</button>${ib('send', 'Enviar', go('ep08f02'), 'primary')}</div></div>`);

def('ep08f02', chatHead('bia') + body(thread(day('hoje') + msg('manda áudio contando', true) + `<button class="msg them audio" data-play>${ico('play')}${waves(24, 9)}<small>0:12</small></button>` + `<button class="msg them audio" data-play>${ico('play')}${waves(18, 0)}<small>0:05</small></button>` + msg('amei a ideia', true)), 'chat') + composer({ send: 'ep03f02' }));

/* ================= EP09–10 · emoji e figuras ================= */
def('ep09f01', chatHead('duda') + body(thread(msg('sábado dá?', false) + msg('dá sim!', true)), 'chat') + `
  <div class="picker"><i class="grab"></i>${chips([['Emoji'], ['Figuras', 'ep10f01']], 0, 'seg')}<div class="emojis">${'😀 😂 🥹 😍 😘 😎 🤔 🫶 👏 🙌 🔥 ✨ ❤️ 💃 🎶 ☕ 📸 👀 😅 🤍 😴 🥳 🙈 👋'.split(' ').map((e) => `<button data-multi>${e}</button>`).join('')}</div>${btn('Inserir', go('ep03f03'), 'primary')}</div>`);

def('ep10f01', chatHead('duda') + body(thread(msg('sábado dá?', false)), 'chat') + `
  <div class="picker tall"><i class="grab"></i>${chips([['Emoji', 'ep09f01'], ['Figuras']], 1, 'seg')}<div class="stickers">${[['oi!', 'a'], ['bora?', 'b'], ['amei', 'c'], ['kkkk', 'd'], ['tô indo', 'a'], ['saudade', 'b']].map(([t, v], i) => `<button class="stk ${v}${i === 1 ? ' sel' : ''}" data-radio>${t}</button>`).join('')}</div>${btn('Enviar figura', go('ep03f02'), 'primary', 'send')}</div>`);

/* ================= EP11 · mensagem temporária ================= */
def('ep11f01', head('Mensagem temporária', { close: true }) + body(`
  ${area('Sua mensagem', 'te conto uma coisa, mas some', 'escreva…')}
  <h3>Some quando?</h3>
  ${chips(['Depois de ler', 'Em 10 s', 'Em 1 h'])}
  ${hint('Duda lê uma vez. Depois não dá para reabrir.')}
  ${list([{ i: 'gear', t: 'Duração padrão', go: 'ep11f05' }])}`) + dock(btn('Enviar mensagem temporária', go('ep11f02'), 'primary', 'send')));

def('ep11f02', chatHead('duda') + body(thread(day('hoje') + `<button class="msg them temp"${go('ep11f03')}>${ico('timer')}<span><b>Mensagem temporária</b><small>toque para ler</small></span></button>` + `<div class="msg them reading"><div class="bar"><i style="width:55%"></i></div>te conto uma coisa: entrei na turma de sábado<small>some em 8 s</small></div>`), 'chat') + composer({ send: 'ep03f03' }));
def('ep11f03', chatHead('duda') + body(thread(day('hoje') + `<div class="msg them gone">${ico('timer')}<span><b>Mensagem expirada</b><small>não dá para reabrir</small></span></div>` + msg('perdi o que era?', true)), 'chat') + composer({ send: 'ep03f03' }));
def('ep11f04', chatHead('duda') + body(thread(day('hoje') + msg('posso te contar?', false) + `<div class="sys">${ico('timer')}Modo temporário ligado: some depois de ler.</div>`), 'chat') + chips([['Normal', 'ep03f02'], ['Temporária']], 1, 'seg above') + composer({ ph: 'some ao ler', timer: true, plus: 'ep11f01', send: 'ep11f02' }));
def('ep11f05', head('Mensagens temporárias') + body(`
  ${list([{ i: 'timer', t: 'Ligar em conversas novas', s: 'você ainda muda em cada conversa', sw: true }])}
  <h3>Duração padrão</h3>
  ${list([{ t: 'Depois de ler', rd: true }, { t: 'Em 10 segundos', rd: false }, { t: 'Em 1 hora', rd: false }, { t: 'Em 1 dia', rd: false }])}`) + dock(btn('Salvar', toast('Preferência salva'), 'primary')));

/* ================= EP12–13 · chamadas ================= */
const callBtn = (i, l, f, v = '') => `<button class="call ${v}"${f ? go(f) : ' data-toggle'}>${ico(i)}<span>${l}</span></button>`;

def('ep12f01', full('neon-selfie', `
  <div class="call-top">${ib('back', 'Voltar', ' data-back', 'on-photo')}<span class="plate sm"><i class="livedot"></i>Duda · 00:42</span></div>
  <div class="selfview">${ph('selfie-sueter')}</div>
  <p class="plate consent">${ico('shield')}Vídeo com o consentimento dos dois. Gravar não é permitido.</p>
  <div class="calls">${callBtn('micoff', 'mudo')}${callBtn('phone', 'encerrar', 'ep03f02', 'end')}${callBtn('videooff', 'câmera')}</div>`, { pos: '50% 30%' }), 'photo');

const ringing = (k, kind, accept) => body(`${av(k, 152, 'story')}<h1>${PEOPLE[k][0]}</h1><p>${kind}</p>`, 'center') + dock(`<div class="calls">${callBtn('x', 'recusar', 'ep03f02')}${callBtn(accept === 'ep12f01' ? 'video' : 'phone', 'aceitar', accept, 'ok')}</div>`);
def('ep12f02', ringing('duda', 'chamada de vídeo…', 'ep12f01'));
def('ep13f01', body(`${av('duda', 152, 'story')}<h1>Duda Prado</h1><p class="timer">00:42</p><p class="note">${ico('shield')}<span>Chamada com o consentimento dos dois.</span></p>`, 'center') + dock(`<div class="calls">${callBtn('micoff', 'mudo')}${callBtn('phone', 'encerrar', 'ep03f02', 'end')}${callBtn('sound', 'viva-voz')}</div>`));
def('ep13f02', ringing('duda', 'chamada de áudio…', 'ep13f01'));

/* ================= EP14 · salas e grupos ================= */
const room = (t, s, n, img, who, msg, feat = '') => `<div class="rcard${feat}"${go('ep14f02')} role="button" tabindex="0"><span class="rpic">${ph(img)}<span class="rlive"><i class="livedot"></i>${n} agora</span></span><span class="rbody"><b>${t}</b><small>${s}</small><span class="rmsg">${av(who[0], 24)}<span><b>@${PEOPLE[who[0]][1]}</b> ${msg}</span></span><span class="rfoot"><span class="stackav">${who.map((k) => av(k, 30)).join('')}</span><span class="rn">+${n - who.length}</span>${mini('Entrar', go('ep14f02'), 'primary')}</span></span></div>`;
def('ep14f01', head('Bate-papo', { noback: true, right: ib('users', 'Criar grupo', go('ep14f03')) }) + body(`
  ${chips(['Música', 'Games', 'Cidades', 'Cinema', 'Papo livre'])}
  <div class="rgrid">
    ${room('Sala Pop', 'lançamentos da semana', 42, 'amigas-video', ['bia', 'mel', 'nina'], 'alguém ouviu o álbum novo?', ' feat')}
    ${room('Dança sem vergonha', 'coreôs e tutoriais', 31, 'danca-janela', ['duda', 'bia', 'ju'], 'ensaio às 20h, vem?')}
    ${room('Make em 5 min', 'produto bom e barato', 18, 'make-mesa', ['mel', 'lara', 'tati'], 'achei um dupe ótimo')}
    ${room('Curitiba hoje', 'rolês perto', 12, 'amigas-cafe', ['tati', 'ju', 'duda'], 'café no centro 17h')}
    ${room('Sofá e série', 'sem spoiler', 9, 'selfie-sueter', ['nina', 'lara', 'mel'], 'vi só até o ep. 3!')}
  </div>`) + tabs('Bate-papo'));

const said = (k, t) => `<div class="said">${av(k, 34)}<div><b>@${PEOPLE[k][1]}</b><p>${t}</p></div></div>`;
def('ep14f02', head('Sala Pop', { right: mini('Sair', go('ep14f01')) + ib('more', 'Moderar', go('ep26f01')) }) + body(`
  <div class="sys">${ico('shield')}Sala moderada. Respeito ou saída.</div>
  <div class="thread">${said('bia', 'oi gente, alguém ouviu o álbum novo?')}${said('mel', 'ouvi duas vezes já')}${said('nina', 'a faixa 3 é a melhor')}${said('ju', 'discordo, a 5 🙌')}${said('tati', 'cheguei agora, resumo?')}</div>`, 'chat') + composer({ ph: 'falar na sala', send: 'ep14f02' }));

def('ep14f03', head('Grupo de sábado', { right: ib('plus', 'Adicionar', go('ep22f04')) }) + body(`
  <div class="group-head"><span class="stackav">${av('bia', 56)}${av('duda', 56)}${av('mel', 56)}</span><p>4 pessoas · você é admin</p></div>
  <h3>Membros</h3>
  ${list([
    { av: 'voce', t: 'Você', s: 'admin', right: '' },
    { av: 'bia', t: 'Ana Júlia', right: ib('more', 'Opções', toast('Remover ou tornar admin'), 'sm') },
    { av: 'duda', t: 'Duda Prado', right: ib('more', 'Opções', toast('Remover ou tornar admin'), 'sm') },
    { av: 'mel', t: 'Mel Costa', right: ib('more', 'Opções', toast('Remover ou tornar admin'), 'sm') },
  ])}`) + dock(btn('Criar grupo', go('ep14f02'), 'primary', 'plus')));
