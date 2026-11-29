/* F01–F53 · conta, random, direct, like, notificações, mídia no chat, chamadas, salas */
'use strict';

const SCREENS = {};
/* cls: 'pink' (momento) · 'photo' (sempre escuro) · 'creator' */
const def = (id, html, cls = '') => { SCREENS[id] = { html, cls }; };

/* ================= EP01 · conta simplificada ================= */
/* entrada: sessão silenciosa, sem botão; segue sozinha para o Random Call (toque adianta) */
def('F01', `<div class="body center boot" data-auto="F188"${go('F188')} role="button" tabindex="0">
  <div class="hero-mark">${brand('simbolo-preto-transparente', 'symbol', 'Clozzy')}</div>
  ${title('Você já está dentro.', 'Sua conta nasce neste aparelho, sem cadastro.')}
  <p class="booting" role="status"><i></i>Abrindo o Random Call…</p>
</div>`);

def('F02', head('Conta', { noback: true, right: ib('bell', 'Notificações', go('F20'), 'dot') }) + body(`
  <button class="profile-card"${go('F03')}>${av('voce', 64, 'story')}<span><b>@voce</b><small>toque para trocar a foto<br>conta a1b2c3d4-7f3e</small></span></button>
  ${list([
    { i: 'camera', t: 'Foto de perfil', go: 'F03' },
    { i: 'edit', t: 'Completar cadastro', s: 'recupere a conta em outro aparelho', go: 'F94' },
    { i: 'card', t: 'Meu cartão', go: 'F04' },
    { i: 'bell', t: 'Notificações', go: 'F30' },
    { i: 'link', t: 'Clozzy Link', go: 'F138' },
    { i: 'lock', t: 'Privacidade do perfil', go: 'F56' },
    { i: 'star', t: 'Destaques', go: 'F78' },
    { i: 'award', t: 'Seu progresso', go: 'F145' },
    { i: 'wallet', t: 'Afiliados', go: 'F146' },
    { i: 'shield', t: 'Ajuda e privacidade', go: 'F126' },
    { i: 'out', t: 'Sair', go: 'F05' },
  ])}`) + tabs('Conta'));

def('F03', head('Foto de perfil') + body(`
  <div class="avatar-edit">${av('voce', 184)}</div>
  ${hint('É ela que aparece para quem você puxa assunto.')}
  <div class="two">${btn('Galeria', toast('Galeria aberta'), 'sec', 'image')}${btn('Câmera', toast('Câmera aberta'), 'sec', 'camera')}</div>
`, 'center') + dock(btn('Salvar foto', toast('Foto atualizada'), 'primary') + btn('Remover foto', toast('Foto removida'), 'text')));

def('F04', head('Meu cartão') + body(`
  <div class="badge">
    ${brand('logo-estrela-preto-transparente', 'logo')}
    ${av('voce', 104, 'story')}
    <h2>@voce</h2>
    <p>conta ativa · a1b2c3d4</p>
    ${qr(11)}
    <small>mostre para entrar com sua conta</small>
  </div>`, 'center') + dock(btn('Baixar cartão', toast('Cartão salvo nas fotos'), 'primary', 'download') + btn('Compartilhar', go('F61'), 'sec', 'share')));

def('F05', head('Sair') + body(`
  ${title('Vai sair deste aparelho?', 'Sem e-mail vinculado, uma conta nova pode ser criada na próxima abertura.')}
  ${note('mail', 'Vincule um e-mail antes e não perca nada.')}
  ${list([{ i: 'mail', t: 'Vincular e-mail', go: 'F97' }])}`) + dock(btn('Sair deste aparelho', toast('Você saiu'), 'primary') + btn('Desativar conta', toast('Conta desativada'), 'ghost') + btn('Excluir conta', toast('Pedido de exclusão enviado'), 'text')));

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
  <div class="two">${btn('Agora não', ' data-back', 'sec')}${btn('Continuar', go('F06'), 'primary')}</div>
  <p class="hint">sem liberar, a chamada não começa</p>
</div></div>`;

/* tela inteira, sem menu: vídeo, pular / stop / denunciar e mensagens; a barra de texto fecha a tela */
/* sem them = F188 (permissão): sem PiP “você” — câmera ainda não liberada */
const call2 = (them, inner, cls = '') => body(`
  <div class="rv"><div class="rv-a"${them ? '' : ' style="background:#000"'}>${them ? ph(them, '', '50% 25%') : ''}<span class="live">ao vivo</span><span class="nm handle">@bia</span></div>${them ? `<div class="rv-me" data-pip title="Arraste para mover">${ph('selfie-sueter', '', '50% 25%')}<span>você</span></div>` : ''}</div>
  <div class="callbar">${btn('Pular', go(cls) + toast('Nova pessoa na chamada'), 'sec', 'skip')}${btn('Stop', ' data-call-stop', 'ghost', 'x')}${btn('Denunciar', go('F19'), 'ghost', 'flag')}</div>
  ${peerCard('bia')}
  ${inner}`, 'chat rvcall');

def('F188', call2(null, '', 'F06').replace('<span class="live">', permModal() + '<span class="live">'));

def('F06', head('Random Call') + call2('danca-janela', `<p class="hint">As mensagens ficam só nesta chamada.</p>`, 'F07') + composer({ send: 'F08' }));

def('F07', head('@bia · random') + call2('danca-janela', thread(msg('oi, tudo bem?', false) + msg('e aí! de onde você é?', true)) + `<p class="hint">O vídeo é ao vivo e não fica salvo na conversa.</p>`, 'F06') + composer({ send: 'F08' }));

def('F08', head('@bia · random') + call2('danca-janela', thread(msg('e aí 👋', false) + msg('puxa assunto: qual a última música que você ouviu?', false, 'tip')), 'F06') + composer({ val: 'e aí! tava ouvindo agora mesmo', send: 'F07' }));

/* ================= EP03 · direct ================= */
const convo = (k, last, time, o = {}) => ({ av: k, presence: true, size: 54, ring: o.ring || '', t: PEOPLE[k][0], s: last, right: `<span class="meta">${time}${o.n ? '<i class="unread"></i>' : ''}</span>`, go: o.go || 'F11', cls: o.n ? 'new' : '' });

def('F09', head('Direct', { noback: true, right: ib('edit', 'Nova conversa', go('F92')) }) + body(`
  <button class="request"${go('F16')}><span>${ico('mail')}Solicitações</span><b>2</b></button>
  ${list([
    convo('duda', 'danço! de onde você surgiu? 👀', 'agora', { n: true }),
    convo('lara', 'te mandei no privado', '12 min', { n: true, ring: 'close' }),
    convo('bia', 'Áudio · 0:12', '1 h', { go: 'F39' }),
    convo('mel', 'Foto temporária', 'ontem', { go: 'F34' }),
    convo('ju', 'combinado então', 'ontem'),
    convo('nina', 'você: kkkk verdade', 'seg'),
  ])}`) + tabs('Direct'));

def('F11', chatHead('duda') + body(thread(day('hoje') + msg('oi, vi que você também dança', true) + msg('danço! de onde você surgiu? 👀', false) + msg('tô conhecendo gente nova', true) + `<button class="msg them media"${go('F34')}>${ph('danca-janela', '', '50% 25%')}</button>` + msg('olha o ensaio de hoje', false) + msg('muito bom! quero ver o resto', true)), 'chat') + composer({ send: 'F12' }));

def('F12', chatHead('duda') + body(thread(day('hoje') + msg('olha o ensaio de hoje', false) + msg('muito bom! quero ver o resto', true) + `<span class="status">enviada</span>`), 'chat') + composer({ val: 'bora gravar um juntas?', send: 'F13' }));

def('F13', chatHead('duda', { sub: 'digitando…' }) + body(thread(day('hoje') + msg('bora gravar um juntas?', true) + `<span class="status">vista</span>` + day('novas mensagens') + msg('bora!! sábado dá?', false, 'new') + `<div class="msg them typing"><i></i><i></i><i></i></div>`), 'chat') + composer({ send: 'F12' }));

def('F14', head('Solicitação') + body(`
  <div class="req-head">${av('tati', 104, 'story')}<h2>Tati Lima</h2><p>@tati quer te mandar mensagem</p>${mini('Ver perfil', go('F54'))}</div>
  ${thread(msg('oi! vi seu comentário no short, curti', false))}
  ${hint('Se aceitar, a conversa continua neste Direct. Tati só sabe que você viu depois de aceitar.')}`) + dock(`<div class="two">${btn('Recusar', go('F16'), 'sec')}${btn('Aceitar', go('F15'), 'primary')}</div>` + btn('Denunciar ou bloquear', go('F127'), 'text')));

def('F15', chatHead('tati') + body(thread(`<div class="sys">${ico('check')}Solicitação aceita. A conversa fica aqui.</div>` + msg('oi! vi seu comentário no short, curti', false) + msg('oi Tati! aceitei, conta mais', true)), 'chat') + composer({ send: 'F11' }));

def('F16', head('Solicitações') + body(`
  ${hint('Gente que você ainda não conhece. Você decide quem entra.')}
  <div class="list">
    ${[['tati', 'oi! vi seu comentário no short', 'agora'], ['nina', 'você é de Curitiba também?', '1 h'], ['ju', 'amei o vídeo de ontem', '3 h'], ['mel', 'posso te mandar uma coisa?', 'ontem']].map(([k, s, h]) => `<div class="req"${go('F14')} role="button" tabindex="0">${avp(k, 50)}<span class="tx"><b>${PEOPLE[k][0]}</b><small>${s} · ${h}</small></span>${mini('Aceitar', go('F15'), 'primary')}${ib('x', 'Recusar', toast('Solicitação recusada'), 'sm')}</div>`).join('')}
  </div>`));

/* ================= EP04 · random like ================= */
def('F17', head('Random Like', { right: ib('flag', 'Denunciar', go('F19')) }) + body(`
  <div class="like-card">${ph('selfie-chapeu', '', '50% 30%')}<div class="plate"><b>Tati, 21</b><small>viagem, café e foto</small></div></div>
  <div class="like-acts">
    <button class="round"${toast('Próxima pessoa')} aria-label="Pular">${ico('x')}</button>
    <button class="round primary big"${go('F18')} aria-label="Curtir">${ico('heart')}</button>
    <button class="round"${go('F91')} aria-label="Encerrar">${ico('out')}</button>
  </div>
  <div class="like-lbl"><span>pular</span><span>curtir</span><span>encerrar</span></div>
`) + tabs('Random Like'));

def('F18', body(`
  <div class="pair">${av('voce', 128, 'story')}${av('tati', 128, 'story')}</div>
  <h1 class="moment">Vocês se<br>curtiram.</h1>
  <p>Agora é com vocês.</p>
`, 'center') + dock(btn('Mandar mensagem', go('F15'), 'primary') + btn('Continuar conhecendo', go('F17'), 'text')), 'pink');

def('F19', sheet('selfie-chapeu', `
  <h2>O que você quer fazer?</h2>
  ${list([
    { i: 'flag', t: 'Denunciar', s: 'a pessoa não fica sabendo', go: 'F127' },
    { i: 'block', t: 'Bloquear', s: 'vocês não se veem mais', toast: 'Pessoa bloqueada' },
  ])}
  ${btn('Cancelar', ' data-back', 'ghost')}`, { blur: true }), 'photo');

/* ================= EP05 · notificações ================= */
const notif = (o) => ({ ...o, right: `<span class="meta">${o.h}${o.n ? '<i class="unread"></i>' : ''}</span>`, cls: o.n ? 'new' : '' });

def('F20', head('Notificações', { right: mini('Limpar', go('F29') + toast('Tudo lido'), 'text') }) + body(`
  ${chips(['Todas', 'Mensagens', 'Pagamentos'])}
  ${list([
    notif({ av: 'duda', t: 'Duda te mandou mensagem', h: 'agora', n: true, go: 'F21' }),
    notif({ i: 'video', t: 'Duda te ligou por vídeo', h: '3 min', n: true, go: 'F48' }),
    notif({ i: 'phone', t: 'Duda te ligou', h: '5 min', n: true, go: 'F50' }),
    notif({ av: 'tati', t: 'Tati pediu para te seguir', h: '8 min', n: true, go: 'F22' }),
    notif({ i: 'check', t: 'Pagamento confirmado', s: 'Close', h: '2 h', go: 'F24' }),
    notif({ av: 'lara', ring: 'close', t: 'Seu close está liberado', h: '2 h', go: 'F23' }),
    notif({ i: 'clock', t: 'Seu close vence em 3 dias', h: 'ontem', go: 'F25' }),
    notif({ i: 'lock', t: 'Novidade para você', s: 'a prévia não mostra preço nem mídia', h: 'ontem', go: 'F21' }),
    notif({ i: 'wallet', t: 'Saque em processamento', h: 'seg', go: 'F26' }),
    notif({ i: 'link', t: 'Entrou comissão', h: 'seg', go: 'F27' }),
    notif({ i: 'mega', t: 'Campanha com 7 conversões', h: 'seg', go: 'F28' }),
  ])}`));

const aviso = (lead, t, s, acts) => head('Aviso') + body(`<div class="aviso">${lead}<h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`, 'center') + dock(acts);

def('F21', aviso(av('duda', 104, 'story'), 'Duda te mandou<br>mensagem', 'Abra para ler.', btn('Abrir conversa', go('F11'), 'primary')));
def('F22', aviso(av('tati', 104, 'story'), 'Tati pediu para<br>te seguir', 'Seu perfil é privado. Você decide quem entra.', `<div class="two">${btn('Recusar', toast('Pedido recusado'), 'sec')}${btn('Aceitar', toast('Tati agora te segue'), 'primary')}</div>` + btn('Ver todos os pedidos', go('F60'), 'text')));
def('F23', aviso(`<span class="close-badge">${av('lara', 104, 'close')}${star()}</span>`, 'Você está<br>no close.', 'O close da Lara foi liberado.', btn('Abrir close', go('F81'), 'primary')));

def('F24', head('Pagamento') + body(`
  ${chips(['Pago', 'Falhou', 'Expirado'])}
  <div class="aviso">${medal('check', 'ok')}<h2>Pix confirmado</h2><p>Liberado na hora.</p></div>
  ${card(`<div class="kv"><span>item</span><b>Close da Lara</b></div><div class="kv"><span>valor</span><b>R$ 29,90</b></div><div class="kv"><span>quando</span><b>hoje, 14:02</b></div>`)}`) + dock(btn('Ver o conteúdo', go('F81'), 'primary') + btn('Ver status', go('F119'), 'text')));

def('F25', aviso(`<span class="close-badge">${av('lara', 104, 'close')}${star()}</span>`, 'Seu close vence<br>em 3 dias', 'Close da Lara · até 12/12.', btn('Renovar', go('F115'), 'primary') + btn('Agora não', ' data-back', 'text')));

def('F26', head('Saque') + body(`
  <div class="aviso">${medal('wallet')}<h2>Saque processando</h2><p>R$ 200,00 para a sua chave Pix.</p></div>
  <ol class="track"><li class="on"><b>Pedido recebido</b><small>hoje, 10:12</small></li><li class="on"><b>Em processamento</b><small>até 2 dias úteis</small></li><li><b>Pago no Pix</b></li></ol>`) + dock(btn('Ver extrato', go('F133'), 'primary')), 'creator');

def('F27', aviso(medal('link'), 'Entrou comissão', '+ R$ 5,98 por uma venda pelo seu link.', btn('Ver extrato', go('F150'), 'primary')));
def('F28', aviso(medal('mega'), '7 conversões', 'Campanha Close novembro.', btn('Abrir métricas', go('F155'), 'primary')));

def('F29', head('Notificações') + body(`<div class="empty">${medal('bell')}<h2>Nada por aqui ainda</h2><p>Quando alguém te chamar, aparece aqui.</p></div>`, 'center') + dock(btn('Conhecer gente', go('F91'), 'primary')));

def('F30', head('Preferências') + body(`
  <h3>Avisar sobre</h3>
  ${list([
    { t: 'Mensagens', sw: true }, { t: 'Pedidos e aceites', sw: true }, { t: 'Pagamentos', sw: true }, { t: 'Vencimentos', sw: true }, { t: 'Saques e vendas', sw: true }, { t: 'Afiliado', sw: false },
  ])}
  <h3>Neste aparelho</h3>
  ${list([{ t: 'Notificações do celular', s: 'sem preço nem mídia na tela bloqueada', sw: true, go: 'F31' }])}`));

def('F31', `<div class="lockscreen"><time>9:41</time><span>sábado, 28 de novembro</span>
  <div class="push">${brand('app-icon-pink-deep', 'appic', '')}<div><b>Clozzy</b><small>tem recado novo pra você 👀</small></div><em>agora</em></div>
  <div class="osdialog"><h2>Clozzy quer enviar notificações</h2><p>Mensagens, pedidos e pagamentos. Você escolhe quais.</p><div class="two">${btn('Não', ' data-back', 'sec')}${btn('Permitir', go('F30'), 'primary')}</div></div></div>`);

/* ================= EP06 · chat fotos ================= */
const sendMedia = (o) => head(o.t, { close: true, right: o.right || '' }) + body(`
  <div class="preview">${ph(o.img, '', o.pos)}${o.video ? `<span class="playbig">${ico('play')}</span><span class="vd">${ico('play')}${o.video}</span>` : ''}${o.badge ? `<span class="plate sm">${ico('timer')}${o.badge}</span>` : ''}</div>
  ${o.opts || ''}
  ${hint(o.hint)}`) + dock(btn(o.cta, go(o.next || 'F11'), 'primary', 'send'));

def('F32', sendMedia({ t: 'Foto temporária', img: 'make-sorriso', badge: 'ver 1 vez', opts: chips(['Ver 1 vez', '10 s', '30 s'], 0, 'center'), hint: 'Some depois de vista. Não fica no fio.', cta: 'Enviar foto temporária', next: 'F34' }));
def('F33', sendMedia({ t: 'Foto', img: 'amigas-selfie', opts: chips([['Foto'], ['Temporária', 'F32'], ['Vídeo', 'F36'], ['Texto', 'F45']], 0, 'center'), hint: 'Fica no fio para vocês dois.', cta: 'Enviar foto' }));

def('F34', chatHead('mel') + body(thread(msg('olha isso', false) + `<button class="msg them temp open"${toast('Abrindo foto')}>${ico('timer')}<span><b>Foto temporária</b><small>toque para ver uma vez</small></span></button>`), 'chat') + `
  <div class="viewer">${ph('make-sorriso')}<div class="viewer-top"><div class="bar"><i style="width:62%"></i></div><span class="plate sm">${ico('timer')}some em 6 s</span>${ib('x', 'Fechar', ' data-back', 'on-photo')}</div></div>`, 'photo');

/* ================= EP07 · chat vídeos ================= */
def('F35', sendMedia({ t: 'Vídeo temporário', img: 'danca-tripe', video: '0:14', badge: 'ver 1 vez', opts: chips(['Ver 1 vez', 'Reprise 1×'], 0, 'center'), hint: 'Some depois de assistido.', cta: 'Enviar vídeo temporário', next: 'F37' }));
def('F36', sendMedia({ t: 'Vídeo', img: 'espelho-ruiva', video: '0:32', pos: '50% 20%', opts: chips([['Fica no Direct'], ['Temporário', 'F35']], 0, 'center'), hint: 'Fica no fio para vocês dois.', cta: 'Enviar vídeo' }));
def('F37', `<div class="viewer solo">${ph('danca-tripe')}<div class="viewer-top"><div class="bar"><i style="width:38%"></i></div><button class="tag"${go('F11')}>${av('mel', 32)}<span><b>@mel</b><small>vídeo temporário</small></span></button>${ib('x', 'Fechar', go('F11'), 'on-photo')}</div><span class="playbig">${ico('pause')}</span><span class="plate bottom">some depois de assistir · 0:05 / 0:14</span></div>`, 'photo');

/* ================= EP08 · chat áudio ================= */
def('F38', chatHead('bia') + body(thread(msg('manda áudio contando', false)), 'chat') + `
  <div class="recorder"><div class="rec-line"><i class="recdot"></i><b>0:07</b>${waves(30, 30)}</div><p>gravando… segure para continuar</p><div class="rec-acts">${ib('trash', 'Cancelar', go('F11'), 'solid')}<button class="round primary big" aria-label="Gravar">${ico('mic')}</button>${ib('send', 'Enviar', go('F39'), 'primary')}</div></div>`);

def('F39', chatHead('bia') + body(thread(day('hoje') + msg('manda áudio contando', true) + `<button class="msg them audio" data-play>${ico('play')}${waves(24, 9)}<small>0:12</small></button>` + `<button class="msg them audio" data-play>${ico('play')}${waves(18, 0)}<small>0:05</small></button>` + msg('amei a ideia', true)), 'chat') + composer({ send: 'F11' }));

/* ================= EP09–10 · emoji e figuras ================= */
def('F40', chatHead('duda') + body(thread(msg('sábado dá?', false) + msg('dá sim!', true)), 'chat') + `
  <div class="picker"><i class="grab"></i>${chips([['Emoji'], ['Figuras', 'F41']], 0, 'seg')}<div class="emojis">${'😀 😂 🥹 😍 😘 😎 🤔 🫶 👏 🙌 🔥 ✨ ❤️ 💃 🎶 ☕ 📸 👀 😅 🤍 😴 🥳 🙈 👋'.split(' ').map((e) => `<button data-multi>${e}</button>`).join('')}</div>${btn('Inserir', go('F12'), 'primary')}</div>`);

def('F41', chatHead('duda') + body(thread(msg('sábado dá?', false)), 'chat') + `
  <div class="picker tall"><i class="grab"></i>${chips([['Emoji', 'F40'], ['Figuras']], 1, 'seg')}<div class="stickers">${[['oi!', 'a'], ['bora?', 'b'], ['amei', 'c'], ['kkkk', 'd'], ['tô indo', 'a'], ['saudade', 'b']].map(([t, v], i) => `<button class="stk ${v}${i === 1 ? ' sel' : ''}" data-radio>${t}</button>`).join('')}</div>${btn('Enviar figura', go('F11'), 'primary', 'send')}</div>`);

/* ================= EP11 · mensagem temporária ================= */
def('F42', head('Mensagem temporária', { close: true }) + body(`
  ${area('Sua mensagem', 'te conto uma coisa, mas some', 'escreva…')}
  <h3>Some quando?</h3>
  ${chips(['Depois de ler', 'Em 10 s', 'Em 1 h'])}
  ${hint('Duda lê uma vez. Depois não dá para reabrir.')}
  ${list([{ i: 'gear', t: 'Duração padrão', go: 'F46' }])}`) + dock(btn('Enviar mensagem temporária', go('F43'), 'primary', 'send')));

def('F43', chatHead('duda') + body(thread(day('hoje') + `<button class="msg them temp"${go('F44')}>${ico('timer')}<span><b>Mensagem temporária</b><small>toque para ler</small></span></button>` + `<div class="msg them reading"><div class="bar"><i style="width:55%"></i></div>te conto uma coisa: entrei na turma de sábado<small>some em 8 s</small></div>`), 'chat') + composer({ send: 'F12' }));
def('F44', chatHead('duda') + body(thread(day('hoje') + `<div class="msg them gone">${ico('timer')}<span><b>Mensagem expirada</b><small>não dá para reabrir</small></span></div>` + msg('perdi o que era?', true)), 'chat') + composer({ send: 'F12' }));
def('F45', chatHead('duda') + body(thread(day('hoje') + msg('posso te contar?', false) + `<div class="sys">${ico('timer')}Modo temporário ligado: some depois de ler.</div>`), 'chat') + chips([['Normal', 'F11'], ['Temporária']], 1, 'seg above') + composer({ ph: 'some ao ler', timer: true, plus: 'F42', send: 'F43' }));
def('F46', head('Mensagens temporárias') + body(`
  ${list([{ i: 'timer', t: 'Ligar em conversas novas', s: 'você ainda muda em cada conversa', sw: true }])}
  <h3>Duração padrão</h3>
  ${list([{ t: 'Depois de ler', rd: true }, { t: 'Em 10 segundos', rd: false }, { t: 'Em 1 hora', rd: false }, { t: 'Em 1 dia', rd: false }])}`) + dock(btn('Salvar', toast('Preferência salva'), 'primary')));

/* ================= EP12–13 · chamadas ================= */
const callBtn = (i, l, f, v = '') => `<button class="call ${v}"${f ? go(f) : ' data-toggle'}>${ico(i)}<span>${l}</span></button>`;

def('F47', full('neon-selfie', `
  <div class="call-top">${ib('back', 'Voltar', ' data-back', 'on-photo')}<span class="plate sm"><i class="livedot"></i>Duda · 00:42</span></div>
  <div class="selfview">${ph('selfie-sueter')}</div>
  <p class="plate consent">${ico('shield')}Vídeo com o consentimento dos dois. Gravar não é permitido.</p>
  <div class="calls">${callBtn('micoff', 'mudo')}${callBtn('phone', 'encerrar', 'F11', 'end')}${callBtn('videooff', 'câmera')}</div>`, { pos: '50% 30%' }), 'photo');

const ringing = (k, kind, accept) => body(`${av(k, 152, 'story')}<h1>${PEOPLE[k][0]}</h1><p>${kind}</p>`, 'center') + dock(`<div class="calls">${callBtn('x', 'recusar', 'F11')}${callBtn(accept === 'F47' ? 'video' : 'phone', 'aceitar', accept, 'ok')}</div>`);
def('F48', ringing('duda', 'chamada de vídeo…', 'F47'));
def('F49', body(`${av('duda', 152, 'story')}<h1>Duda Prado</h1><p class="timer">00:42</p><p class="note">${ico('shield')}<span>Chamada com o consentimento dos dois.</span></p>`, 'center') + dock(`<div class="calls">${callBtn('micoff', 'mudo')}${callBtn('phone', 'encerrar', 'F11', 'end')}${callBtn('sound', 'viva-voz')}</div>`));
def('F50', ringing('duda', 'chamada de áudio…', 'F49'));

/* ================= EP14 · salas e grupos ================= */
const room = (t, s, n, img, who, msg, feat = '') => `<div class="rcard${feat}"${go('F52')} role="button" tabindex="0"><span class="rpic">${ph(img)}<span class="rlive"><i class="livedot"></i>${n} agora</span></span><span class="rbody"><b>${t}</b><small>${s}</small><span class="rmsg">${av(who[0], 24)}<span><b>@${PEOPLE[who[0]][1]}</b> ${msg}</span></span><span class="rfoot"><span class="stackav">${who.map((k) => av(k, 30)).join('')}</span><span class="rn">+${n - who.length}</span>${mini('Entrar', go('F52'), 'primary')}</span></span></div>`;
def('F51', head('Bate-papo', { noback: true, right: ib('users', 'Criar grupo', go('F53')) }) + body(`
  ${chips(['Música', 'Games', 'Cidades', 'Cinema', 'Papo livre'])}
  <div class="rgrid">
    ${room('Sala Pop', 'lançamentos da semana', 42, 'amigas-video', ['bia', 'mel', 'nina'], 'alguém ouviu o álbum novo?', ' feat')}
    ${room('Dança sem vergonha', 'coreôs e tutoriais', 31, 'danca-janela', ['duda', 'bia', 'ju'], 'ensaio às 20h, vem?')}
    ${room('Make em 5 min', 'produto bom e barato', 18, 'make-mesa', ['mel', 'lara', 'tati'], 'achei um dupe ótimo')}
    ${room('Curitiba hoje', 'rolês perto', 12, 'amigas-cafe', ['tati', 'ju', 'duda'], 'café no centro 17h')}
    ${room('Sofá e série', 'sem spoiler', 9, 'selfie-sueter', ['nina', 'lara', 'mel'], 'vi só até o ep. 3!')}
  </div>`) + tabs('Bate-papo'));

const said = (k, t) => `<div class="said">${av(k, 34)}<div><b>@${PEOPLE[k][1]}</b><p>${t}</p></div></div>`;
def('F52', head('Sala Pop', { right: mini('Sair', go('F51')) + ib('more', 'Moderar', go('F127')) }) + body(`
  <div class="sys">${ico('shield')}Sala moderada. Respeito ou saída.</div>
  <div class="thread">${said('bia', 'oi gente, alguém ouviu o álbum novo?')}${said('mel', 'ouvi duas vezes já')}${said('nina', 'a faixa 3 é a melhor')}${said('ju', 'discordo, a 5 🙌')}${said('tati', 'cheguei agora, resumo?')}</div>`, 'chat') + composer({ ph: 'falar na sala', send: 'F52' }));

def('F53', head('Grupo de sábado', { right: ib('plus', 'Adicionar', go('F105')) }) + body(`
  <div class="group-head"><span class="stackav">${av('bia', 56)}${av('duda', 56)}${av('mel', 56)}</span><p>4 pessoas · você é admin</p></div>
  <h3>Membros</h3>
  ${list([
    { av: 'voce', t: 'Você', s: 'admin', right: '' },
    { av: 'bia', t: 'Bia Rocha', right: ib('more', 'Opções', toast('Remover ou tornar admin'), 'sm') },
    { av: 'duda', t: 'Duda Prado', right: ib('more', 'Opções', toast('Remover ou tornar admin'), 'sm') },
    { av: 'mel', t: 'Mel Costa', right: ib('more', 'Opções', toast('Remover ou tornar admin'), 'sm') },
  ])}`) + dock(btn('Criar grupo', go('F52'), 'primary', 'plus')));
