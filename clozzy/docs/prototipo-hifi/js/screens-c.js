/* EP22–EP32 · close, checkout, listas, ajuda, studio, link, gamificação, afiliados, campanhas, idade */
'use strict';

const personRow = (k, right, s = '') => ({ av: k, t: PEOPLE[k][0], s: s || '@' + PEOPLE[k][1], right });
const removeBtn = () => mini('Remover', go('ep22f05'));
const addBtn = () => ib('plus', 'Adicionar', toast('Adicionada'), 'solid sm');

/* ================= EP22 · close friends ================= */
def('ep22f01', head('Close friends', { right: ib('plus', 'Criar círculo', go('ep22f03')) }) + body(`
  ${chips(['Close', 'VIP'])}
  ${stats([['18', 'no close'], ['4', 'no VIP']])}
  ${list(['duda', 'bia', 'mel', 'ju', 'nina'].map((k) => ({ ...personRow(k, removeBtn()), ring: 'close', go: 'ep22f02' })))}`) + dock(btn('Incluir pessoas', go('ep22f04'), 'primary', 'plus')));

def('ep22f02', body(`
  ${profileHead('duda', { cover: 'ringlight-neon', bio: 'vlog sem corte e look do dia' })}
  <div class="two pad">${btn('Seguindo', go('ep15f05'), 'sec', 'check')}${btn('Mensagem', go('ep03f02'), 'sec')}</div>
  <div class="inset"><h3>${star()}Adicionar ao close friends</h3><p>Escolha o círculo.</p>${chips(['Close', 'VIP'])}${btn('Adicionar', toast('Duda entrou no seu close'), 'primary')}</div>`, 'nopad'), 'profile');

def('ep22f03', head('Criar círculo', { close: true }) + body(`<div class="hero-mark">${star('xl')}</div>${field('Nome do círculo', 'VIP', 'ex.: VIP')}${hint('Só você vê o nome do círculo.')}`) + dock(btn('Criar', go('ep22f04'), 'primary')));
def('ep22f04', head('Incluir no close') + body(`${searchBar()}${hint('Quem você já aceitou como seguidor.')}${list(['tati', 'lara', 'duda', 'bia', 'mel'].map((k) => personRow(k, addBtn())))}`) + dock(btn('Concluir', go('ep22f01'), 'primary')));
def('ep22f05', sheet('selfie-perto', `<div class="aviso">${av('mel', 84, 'close')}<h2>Remover Mel do close?</h2><p>Mel deixa de ver o que é do círculo. Ninguém avisa.</p></div>${btn('Remover', go('ep22f01') + toast('Removida do close'), 'primary')}${btn('Cancelar', ' data-back', 'ghost')}`, { blur: true }), 'photo');

const lockedHero = (f = 'make-sorriso') => `<div class="locked-hero">${ph(f)}${star('lg')}<span>Só quem entra, vê.</span></div>`;
def('ep22f06', sheet('make-sorriso', `
  <div class="sh-head">${star('md')}<h2>Close da Lara</h2></div>
  ${benefits(['o que está trancado', 'stories do close', 'Direct do close'])}
  ${price('R$ 29,90', '/mês')}<p class="muted">Cancela quando quiser.</p>
  ${btn('Pagar', go('ep23f01'), 'primary')}`, { blur: true }), 'photo');

def('ep22f07', head('Oferta no privado', { right: '<span class="pill-creator">CRIADORA</span>' }) + body(`
  <div class="to">${av('duda', 36)}<span>para <b>Duda</b></span></div>
  ${chips(['Close', 'Pack', 'Item'])}
  ${field('O que você está oferecendo', 'Close mensal')}${field('Preço', 'R$ 29,90', 'R$')}
  <h3>Como chega no Direct</h3>
  <div class="offer-card">${star('md')}<span><b>Close mensal</b><small>R$ 29,90 · cancela quando quiser</small></span></div>`) + dock(btn('Enviar no privado', go('ep03f02') + toast('Oferta enviada'), 'primary', 'send')), 'creator');

def('ep22f08', body(`
  <div class="cover tall">${ph('ringlight-rosa')}${ib('back', 'Voltar', ' data-back', 'on-photo')}</div>
  <div class="ph-head">${av('lara', 84, 'close')}<div class="ph-name"><h2>Close da Lara</h2><p>bastidor, stories e conversa</p></div></div>
  ${grid(['selfie-perto', 'make-sorriso', 'ringlight-sorriso', 'vlog-tripe', 'make-mesa', 'tripe-arara'].map((f) => tile(f, { lock: true, go: 'ep22f06' })), 'g3 flush')}`, 'nopad') + dock(btn('Entrar no close', go('ep22f06'), 'primary')));

const studioTop = (t, right = '') => head(t, { right });
def('ep22f09', studioTop('Configurar close') + body(`
  ${field('Nome do close', 'VIP')}${field('Valor', 'R$ 29,90')}
  <h3>Período</h3>${chips(['Mensal', 'Trimestral', 'Avulso'])}
  ${list([{ t: 'Ativo para venda', sw: true }, { t: 'Preço e renovação', go: 'ep22f10' }, { t: 'O que inclui', go: 'ep22f11' }, { t: 'Pagamento', go: 'ep22f12' }, { t: 'Pausar ou arquivar', go: 'ep22f13' }])}`) + dock(btn('Salvar', toast('Close salvo'), 'primary')), 'creator');

def('ep22f10', studioTop('Preço') + body(`
  <div class="bigprice"><button class="round sm" aria-label="Menos" data-step="-1">−</button>${price('<span data-price="29.9">R$ 29,90</span>', '/mês')}<button class="round sm" aria-label="Mais" data-step="1">+</button></div>
  ${list([{ t: 'Renovação automática', s: 'quem assina pode cancelar quando quiser', sw: true }, { t: 'Dias grátis', right: '<span class="meta">0</span>' }])}
  ${note('users', 'Quem já assina mantém o preço até renovar.')}`) + dock(btn('Atualizar preço', toast('Preço atualizado'), 'primary')), 'creator');

def('ep22f11', studioTop('O que inclui') + body(`
  ${list([{ t: 'Stories do close', cb: true }, { t: 'Pack do mês', cb: true }, { t: 'Direct com prioridade', cb: false }, { t: 'Bastidor em primeira mão', cb: false }])}
  ${area('Descrição para quem vai entrar', 'o que eu não posto: bastidor, erro de gravação e conversa', 'conte o que libera')}`) + dock(btn('Salvar', go('ep22f09') + toast('Benefícios salvos'), 'primary')), 'creator');

def('ep22f12', studioTop('Pagamento do close') + body(`
  ${list([{ i: 'pix', t: 'Pix', s: 'liberado na hora', sw: true }, { i: 'card', t: 'Cartão', sw: true }, { i: 'barcode', t: 'Boleto', s: 'até 3 dias úteis', sw: false }])}
  ${hint('Só os métodos ligados aparecem no pagamento.')}
  ${mini('Ver como fica o boleto', go('ep23f04'))}`) + dock(btn('Salvar', go('ep22f09') + toast('Métodos salvos'), 'primary')), 'creator');

def('ep22f13', studioTop('Close VIP') + body(`
  <div class="aviso"><span class="medal">${ico('pause')}</span><h2>Pausar novas vendas?</h2><p>Quem já está no close mantém o acesso até o fim do período.</p></div>
  ${stats([['84', 'no close'], ['R$ 29,90', 'por mês']])}`) + dock(btn('Pausar novas vendas', toast('Vendas pausadas'), 'primary') + btn('Arquivar close', toast('Close arquivado'), 'ghost')), 'creator');

/* ================= EP23 · checkout ================= */
const item = () => `<div class="item">${av('lara', 52, 'close')}<span><b>Close da Lara</b><small>mensal · cancela quando quiser</small></span><em>R$ 29,90</em></div>`;
def('ep23f01', head('Pagar') + body(`
  ${item()}
  <h3>Como você quer pagar?</h3>
  <div class="list">
    ${row({ i: 'pix', t: 'Pix', s: 'liberado na hora', rd: true }).replace('data-radio', 'data-radio data-next="ep23f02"')}${row({ i: 'card', t: 'Cartão', rd: false }).replace('data-radio', 'data-radio data-next="ep23f03"')}
    <div class="row off"><span class="lead">${ico('barcode')}</span><span class="tx"><b>Boleto</b><small>indisponível nesta oferta</small></span></div>
  </div>`) + dock(btn('Continuar', ' data-continue' + go('ep23f02'), 'primary')));

def('ep23f02', head('Pix') + body(`
  ${item()}
  ${qr(23)}
  <div class="linkbox"><span class="mono">00020126580014br.gov.bcb.pix…</span>${ib('copy', 'Copiar', toast('Código copiado'))}</div>
  <p class="waiting">${ico('clock')}Aguardando pagamento · <b>14:59</b></p>`) + dock(btn('Copiar código Pix', toast('Código copiado'), 'primary', 'copy') + btn('Já paguei', go('ep23f05'), 'text')));

def('ep23f03', head('Cartão') + body(`${item()}${field('Número do cartão', '5412 7534 0912 8841', '0000 0000 0000 0000')}<div class="two">${field('Validade', '08/29', 'MM/AA')}${field('CVV', '•••', '000')}</div>${field('Nome no cartão', 'Rafa Carvalho')}${note('shield', 'O nome na fatura é discreto.')}`) + dock(btn('Pagar R$ 29,90', go('ep23f05'), 'primary', 'lock')));

def('ep23f04', head('Boleto') + body(`${item()}<div class="boleto">${Array.from({ length: 56 }, (_, i) => `<i style="width:${1 + ((i * 7) % 4)}px"></i>`).join('')}</div><div class="linkbox"><span class="mono">23790.12345 60000.789012 34000.567890 1 99990000002990</span>${ib('copy', 'Copiar', toast('Linha copiada'))}</div><p class="waiting">${ico('clock')}Compensa em até 3 dias úteis</p>`) + dock(btn('Copiar linha digitável', toast('Linha copiada'), 'primary', 'copy') + btn('Gerar PDF', toast('Boleto gerado'), 'ghost', 'download')));

def('ep23f05', chips(['Pago', 'Aguardando', 'Expirado'], 0, 'center floating') + body(`
  <span class="bigcheck">${ico('check')}</span>
  <h1 class="moment">Você está<br>no close.</h1>
  <p>Pago no Pix. Liberado na hora.</p>`, 'center') + dock(btn('Ver o conteúdo', go('ep18f04'), 'primary')), 'pink');

/* ================= EP24 · listas de transmissão ================= */
def('ep24f01', head('Listas de transmissão', { right: ib('plus', 'Criar lista', go('ep24f02')) }) + body(`
  ${list([{ i: 'users', t: 'VIP', s: '12 pessoas', go: 'ep24f06' }, { i: 'users', t: 'Fãs', s: '48 pessoas', go: 'ep24f06' }, { i: 'users', t: 'Dança de sábado', s: '9 pessoas', go: 'ep24f06' }])}
  ${hint('A mensagem chega no Direct de cada pessoa, em separado.')}`) + dock(btn('Criar lista', go('ep24f02'), 'primary', 'plus')), 'creator');

def('ep24f02', head('Criar lista', { close: true, right: '<span class="stepno">1/3</span>' }) + body(`${steps(1, 3)}${field('Nome da lista', 'VIP', 'ex.: VIP')}${area('Descrição (opcional)', '', 'para que serve')}`) + dock(btn('Próximo: membros', go('ep24f03'), 'primary')), 'creator');
def('ep24f03', head('Membros', { right: '<span class="stepno">2/3</span>' }) + body(`${steps(2, 3)}${searchBar()}${list(['duda', 'bia', 'mel', 'ju', 'nina'].map((k, i) => ({ ...personRow(k), cb: i < 2 })))}`) + dock(btn('Próximo', go('ep24f05'), 'primary')), 'creator');
def('ep24f04', head('VIP · membros') + body(`${list(['duda', 'bia', 'mel', 'ju'].map((k) => personRow(k, mini('Remover', toast('Removida da lista')))))}`) + dock(btn('Adicionar membros', go('ep24f03'), 'primary', 'plus')), 'creator');
def('ep24f05', head('Enviar', { right: '<span class="stepno">3/3</span>' }) + body(`${steps(3, 3)}<div class="to">${ico('users')}<span>para <b>VIP</b> · 12 pessoas</span></div>${area('Mensagem', 'hoje às 20h tem bastidor novo', 'escreva…')}<div class="attach"><span class="thumb lg">${ph('vlog-tripe')}</span><button class="thumb lg add"${toast('Galeria aberta')}>${ico('plus')}<small>mídia</small></button></div>${hint('Vai no Direct de cada membro.')}`) + dock(btn('Enviar para 12', go('ep24f01') + toast('Transmissão enviada'), 'primary', 'send')), 'creator');
def('ep24f06', head('Editar lista') + body(`${field('Nome', 'VIP')}${list([{ i: 'users', t: 'Gerenciar membros', s: '12 pessoas', go: 'ep24f04' }, { i: 'send', t: 'Enviar mensagem', go: 'ep24f05' }])}`) + dock(btn('Salvar', go('ep24f01') + toast('Lista salva'), 'primary') + btn('Apagar lista', go('ep24f01') + toast('Lista apagada'), 'text')), 'creator');

/* ================= EP25–26 · ajuda e denúncia ================= */
def('ep25f01', head('Ajuda e privacidade') + body(`
  ${list([{ i: 'doc', t: 'Termos de uso', go: 'ep21f07' }, { i: 'shield', t: 'Privacidade e LGPD', s: 'pedir cópia ou excluir dados', toast: 'Abrindo LGPD' }, { i: 'flag', t: 'Direitos autorais (DMCA)', s: 'pedir remoção de conteúdo', toast: 'Abrindo DMCA' }, { i: 'block', t: 'Denunciar ou bloquear', go: 'ep26f01' }, { i: 'mail', t: 'Falar com a gente', toast: 'Abrindo contato' }])}
  <div class="foot">${brand('logo-estrela-preto-transparente', 'logo')}<small>só para maiores de 18 anos</small></div>`));

def('ep26f01', head('Denunciar', { close: true }) + body(`
  ${hint('Vale para perfil, mensagem, sala, Random Like e Random Call. A pessoa não fica sabendo.')}
  <h3>O que aconteceu?</h3>
  ${list([{ t: 'Spam ou golpe', cb: true }, { t: 'Assédio', cb: false }, { t: 'Parece menor de idade', cb: false }, { t: 'Conteúdo sem autorização', cb: false }, { t: 'Perfil falso', cb: false }])}
  <div class="three">${btn('Bloquear', toast('Bloqueada'), 'sec', 'block')}${btn('Restringir', toast('Restrita'), 'sec', 'eye')}${btn('Silenciar', toast('Silenciada'), 'sec', 'micoff')}</div>`) + dock(btn('Enviar denúncia', toast('Denúncia enviada'), 'primary')));

/* ================= EP27 · Clozzy Studio ================= */
const chart = (vals) => `<div class="bars">${vals.map((v, i) => `<i style="height:${v}%" class="${i === vals.length - 1 ? 'on' : ''}"></i>`).join('')}</div>`;

def('ep27f01', brandTop(ib('bell', 'Notificações', go('ep05f07'), 'dot') + ib('gear', 'Configurar', go('ep27f09')), true) + body(`
  <div class="balance"><small>Saldo disponível</small>${price('R$ 420,00')}${chart([22, 35, 28, 48, 40, 66, 92])}${mini('Sacar no Pix', go('ep27f07'), 'primary')}</div>
  ${stats([['12', 'vendas'], ['84', 'no close']])}
  ${list([
    { i: 'tag', t: 'Ofertas', go: 'ep27f03' }, { i: 'users', t: 'Close friends', go: 'ep27f05' }, { i: 'wallet', t: 'Extrato e saque', go: 'ep27f06' },
    { i: 'link', t: 'Afiliados', go: 'ep27f08' }, { i: 'mega', t: 'Campanhas', go: 'ep31f01' }, { i: 'send', t: 'Listas de transmissão', go: 'ep24f01' }, { i: 'user', t: 'Perfil público', go: 'ep27f02' }, { i: 'chat', t: 'Oferta no privado', go: 'ep22f07' },
  ])}`), 'creator');

def('ep27f02', head('Perfil público') + body(`
  <div class="cover edit">${ph('ringlight-rosa')}${ib('camera', 'Trocar capa', toast('Galeria aberta'), 'on-photo r')}</div>
  ${field('Nome', 'Lara Mendes')}${field('@ do perfil', 'lara')}${area('Bio', 'conversa boa, make de 5 minutos e bastidor')}`) + dock(btn('Salvar', toast('Perfil salvo'), 'primary') + btn('Ver como público', go('ep15f01'), 'text')), 'creator');

def('ep27f03', head('Ofertas', { right: ib('plus', 'Nova oferta', go('ep27f04')) }) + body(`
  ${chips(['Ativas', 'Pausadas'])}
  ${list([{ lead: `<span class="lead">${star()}</span>`, t: 'Close mensal', s: 'R$ 29,90 · 84 no close', go: 'ep22f09' }, { img: 'make-ringlight', t: 'Pack fotos', s: 'R$ 19,90 · 31 vendas', go: 'ep27f04' }, { img: 'vlog-tripe', t: 'Bastidor do clipe', s: 'R$ 14,90 · 9 vendas', go: 'ep27f04' }])}`) + dock(btn('Nova oferta', go('ep27f04'), 'primary', 'plus')), 'creator');

def('ep27f04', head('Nova oferta', { close: true }) + body(`
  ${chips(['Close', 'Pack', 'Item'])}
  ${field('Título', 'Pack de novembro', 'nome da oferta')}${field('Preço', 'R$ 19,90', 'R$')}
  <h3>Prévia pública</h3>
  <div class="attach"><span class="thumb lg">${ph('make-ringlight')}</span><button class="thumb lg add"${toast('Galeria aberta')}>${ico('plus')}<small>prévia</small></button></div>
  <h3>Mídia do close</h3>
  <div class="attach"><span class="thumb lg lk">${ph('make-sorriso')}${star('c')}</span><button class="thumb lg add"${toast('Galeria aberta')}>${ico('plus')}<small>mídia</small></button></div>`) + dock(btn('Publicar oferta', go('ep27f03') + toast('Oferta publicada'), 'primary')), 'creator');

def('ep27f05', head('Membros do close') + body(`${searchBar()}${list([['duda', 'desde 12/11'], ['bia', 'desde 09/11'], ['mel', 'desde 03/11'], ['ju', 'desde 28/10'], ['nina', 'desde 21/10'], ['tati', 'desde 15/10']].map(([k, s]) => ({ ...personRow(k, mini('Remover', toast('Removida do close')), s), ring: 'close' })))}`), 'creator');

const money = (t, s, v, out = false) => ({ i: out ? 'upload' : 'download', t, s, right: `<span class="money${out ? ' out' : ''}">${v}</span>` });
def('ep27f06', head('Extrato') + body(`
  <div class="balance"><small>Disponível</small>${price('R$ 420,00')}</div>
  ${list([money('Close mensal', '@duda · hoje', '+ R$ 29,90'), money('Pack fotos', '@anajulia · hoje', '+ R$ 19,90'), money('Saque Pix', 'ontem', '− R$ 200,00', true), money('Close mensal', '@mel · 25/11', '+ R$ 29,90'), money('Comissão de afiliado', '25/11', '− R$ 5,98', true)])}`) + dock(btn('Sacar no Pix', go('ep27f07'), 'primary', 'pix')), 'creator');

def('ep27f07', head('Saque Pix') + body(`${field('Valor', 'R$ 200,00', 'R$')}${chips(['R$ 100', 'R$ 200', 'Tudo'], 1)}${field('Chave Pix', 'lara@email.com')}${note('clock', 'Processa em até 2 dias úteis.')}`) + dock(btn('Solicitar saque', go('ep05f07'), 'primary')), 'creator');

def('ep27f08', head('Afiliados') + body(`
  <div class="balance"><small>Comissão padrão</small>${price('20%')}${hint('Quem indica gera um link e recebe a parte da venda.')}</div>
  ${list([{ av: 'tati', t: '@parceira.tati', s: '20% · 8 vendas', go: 'ep30f04' }, { av: 'nina', t: '@parceira.nina', s: '20% · 3 vendas', go: 'ep30f04' }])}`) + dock(btn('Convidar afiliado', go('ep30f06'), 'primary', 'plus')), 'creator');

def('ep27f09', head('Configurar Studio') + body(`${list([{ i: 'pix', t: 'Chave Pix', s: 'lara@email.com', go: 'ep27f07' }, { i: 'bell', t: 'Avisos de venda', sw: true }, { i: 'mail', t: 'Resumo por e-mail', sw: false }, { i: 'user', t: 'Perfil público', go: 'ep27f02' }, { i: 'shield', t: 'Ajuda e privacidade', go: 'ep25f01' }])}`), 'creator');

/* ================= EP28 · Clozzy Link ================= */
const linkBtn = (t, f, v = '', lead = '') => `<button class="lk-btn ${v}"${f ? go(f) : toast('Abrindo ' + t)}>${lead}${t}</button>`;
def('ep28f01', body(`
  ${av('lara', 112, 'story')}<h1>Lara Mendes</h1><p>conversa boa e make de 5 minutos</p>
  <div class="lk-list">${linkBtn('Close friends', 'ep22f08', 'primary', star())}${linkBtn('Instagram')}${linkBtn('WhatsApp')}${linkBtn('Pack fotos', 'ep22f08')}</div>
  <div class="foot">${brand('logo-estrela-preto-transparente', 'logo')}<small>clozzy.app/l/lara</small></div>`, 'center linkpage'));

const linkRow = (t, s, i) => ({ lead: `<span class="lead">${i === 'star' ? star() : ico(i)}</span>`, t, s, right: ib('more', 'Editar', go('ep28f04'), 'sm') });
def('ep28f02', head('Clozzy Link', { right: ib('plus', 'Novo link', go('ep28f03')) }) + body(`
  <div class="linkbox"><span>clozzy.app/l/voce</span>${ib('copy', 'Copiar', toast('Link copiado'))}</div>
  <div class="two">${btn('Ver página', go('ep28f01'), 'sec', 'eye')}${btn('Compartilhar', go('ep28f07'), 'sec', 'share')}</div>
  <h3>Meus links</h3>
  ${list([linkRow('Close friends', 'ativo', 'star'), linkRow('Instagram', 'ativo', 'image'), linkRow('WhatsApp', 'ativo', 'chat')])}
  ${list([{ i: 'drag', t: 'Reordenar', go: 'ep28f05' }, { i: 'image', t: 'Aparência', go: 'ep28f06' }, { i: 'chart', t: 'Cliques', go: 'ep28f08' }])}`) + dock(btn('Adicionar link', go('ep28f03'), 'primary', 'plus')));

def('ep28f03', head('Novo link', { close: true }) + body(`${chips(['URL', 'Close', 'Oferta', 'WhatsApp'])}${field('Título', 'Meu canal', 'como aparece')}${field('Endereço', '', 'https://…')}`) + dock(btn('Adicionar', go('ep28f02') + toast('Link adicionado'), 'primary')));
def('ep28f04', head('Editar link') + body(`${field('Título', 'Instagram')}${field('Endereço', 'https://instagram.com/voce')}${list([{ i: 'eye', t: 'Visível na página', sw: true }])}`) + dock(btn('Salvar', go('ep28f02') + toast('Link salvo'), 'primary') + btn('Apagar link', go('ep28f02') + toast('Link apagado'), 'text')));
def('ep28f05', head('Ordenar') + body(`${hint('Arraste para mudar a ordem.')}<div class="list sortable">${[['Close friends', 'star'], ['Instagram', 'image'], ['WhatsApp', 'chat'], ['Pack fotos', 'tag']].map(([t, i]) => `<div class="row" draggable="true"><span class="lead">${ico('drag')}</span><span class="tx"><b>${t}</b></span>${ib('chev', 'Subir', ' data-up', 'sm up')}</div>`).join('')}</div>`) + dock(btn('Salvar ordem', go('ep28f02') + toast('Ordem salva'), 'primary')));
def('ep28f06', head('Aparência') + body(`
  <div class="mini-page" data-skin="escuro">${av('voce', 64)}<b>@voce</b><span></span><span></span><span></span></div>
  ${chips(['Escuro', 'Claro', 'Marca'], 0, 'center skin')}
  ${list([{ i: 'camera', t: 'Foto e capa', go: 'ep01f03' }])}${field('Bio curta', 'café, dança e conversa boa')}`) + dock(btn('Salvar', go('ep28f02') + toast('Aparência salva'), 'primary')));
def('ep28f07', head('Compartilhar') + body(`${qr(41)}<div class="linkbox"><span>clozzy.app/l/voce</span>${ib('copy', 'Copiar', toast('Link copiado'))}</div>`, 'center') + dock(`<div class="two">${btn('Copiar', toast('Link copiado'), 'sec', 'copy')}${btn('No story', go('ep17f05'), 'primary', 'image')}</div>`));
const meter = (t, n, p) => `<div class="meter"><span><b>${t}</b><em>${n}</em></span><i><b style="width:${p}%"></b></i></div>`;
def('ep28f08', head('Cliques') + body(`${chips(['7 dias', '30 dias'])}${stats([['128', 'no total'], ['42', 'close'], ['19', 'Instagram']])}<div class="balance">${chart([30, 52, 41, 66, 58, 80, 96])}</div>${meter('Close friends', 42, 92)}${meter('Pack fotos', 38, 80)}${meter('WhatsApp', 29, 62)}${meter('Instagram', 19, 40)}`), 'creator');

/* ================= EP29 · gamificação ================= */
def('ep29f01', head('Seu progresso') + body(`
  <div class="level"><span class="medal xl">${ico('award')}</span><h2>Nível 3</h2><p>faltam 2 passos para o nível 4</p><i class="prog"><b style="width:64%"></b></i></div>
  <div class="badges"><div>${ico('chat')}<b>Puxou assunto</b></div><div>${ico('star')}<b>Primeiro short</b></div><div class="off">${ico('lock')}<b>100 seguidores</b></div></div>
  <h3>Próximos passos</h3>
  ${list([{ t: 'Completar o cadastro', cb: false, go: 'ep21f01' }, { t: 'Publicar um story', cb: false, go: 'ep17f05' }, { t: 'Colocar foto de perfil', cb: true }])}`));

/* ================= EP30 · afiliados ================= */
def('ep30f01', head('Afiliados') + body(`
  <div class="balance"><small>A receber</small>${price('R$ 86,00')}</div>
  ${stats([['14', 'vendas'], ['2', 'criadoras']])}
  ${list([{ i: 'link', t: 'Meus links', go: 'ep30f03' }, { i: 'wallet', t: 'Comissões', go: 'ep30f05' }, { i: 'users', t: 'Criadoras', go: 'ep30f06' }])}`) + dock(btn('Gerar link', go('ep30f02'), 'primary', 'plus')));

def('ep30f02', head('Gerar link') + body(`
  ${list([{ av: 'lara', t: 'Criadora', s: '@lara' }, { i: 'tag', t: 'Oferta', s: 'Close mensal' }])}
  <div class="linkbox"><span>clozzy.app/r/voce/lara-close</span>${ib('copy', 'Copiar', toast('Link copiado'))}</div>
  <div class="balance"><small>Sua comissão</small>${price('20%')}</div>`) + dock(`<div class="two">${btn('Copiar', toast('Link copiado'), 'sec', 'copy')}${btn('Compartilhar', go('ep30f07'), 'primary', 'share')}</div>`));

def('ep30f03', head('Meus links') + body(`${chips(['Ativos', 'Todos'])}${list([{ av: 'lara', t: '@lara · Close', s: '12 cliques · 3 vendas', go: 'ep30f04' }, { av: 'bia', t: '@anajulia · Pack', s: '4 cliques · 0 vendas', go: 'ep30f02' }])}`) + dock(btn('Gerar link', go('ep30f02'), 'primary', 'plus')));

def('ep30f04', head('Venda') + body(`
  <div class="aviso"><span class="medal">${ico('link')}</span>${price('+ R$ 5,98')}<p>20% de R$ 29,90</p></div>
  ${card(`<div class="kv"><span>oferta</span><b>Close da Lara</b></div><div class="kv"><span>origem</span><b>seu link</b></div><div class="kv"><span>situação</span><b>pago</b></div>`)}
  ${hint('A venda é creditada a quem gerou o link rastreável.')}`) + dock(btn('Ver comissões', go('ep30f05'), 'primary')));

def('ep30f05', head('Comissões') + body(`<div class="balance"><small>A receber</small>${price('R$ 86,00')}</div>${list([money('Close da Lara', 'hoje', '+ R$ 5,98'), money('Pack da Ana', 'ontem', '+ R$ 3,98'), money('Close da Lara', '26/11', '+ R$ 5,98')])}`) + dock(btn('Sacar no Pix', go('ep27f07'), 'primary', 'pix')));

def('ep30f06', body(`
  ${av('lara', 120, 'story')}<h1>Lara te convidou</h1><p>Indique as ofertas de Lara e receba por venda.</p>
  <div class="balance center"><small>Sua comissão</small>${price('20%')}</div>`, 'center') + dock(`<div class="two">${btn('Recusar', toast('Convite recusado'), 'sec')}${btn('Aceitar', go('ep30f02'), 'primary')}</div>`));

def('ep30f07', head('Close da Lara', { right: brand('logo-estrela-preto-transparente', 'logo sm') }) + body(`
  ${lockedHero('ringlight-sorriso')}
  <div class="item">${av('lara', 52, 'close')}<span><b>Close mensal</b><small>indicado por @voce</small></span><em>R$ 29,90</em></div>
  ${benefits(['o que está trancado', 'stories do close', 'Direct do close'])}`) + dock(btn('Continuar compra', go('ep23f01'), 'primary')));

/* ================= EP31 · campanhas ================= */
def('ep31f01', head('Campanhas', { right: ib('plus', 'Criar', go('ep31f02')) }) + body(`
  ${list([{ i: 'mega', t: 'Close novembro', s: 'ativa · 42 cliques', go: 'ep31f03' }, { i: 'pause', t: 'Pack stories', s: 'pausada', go: 'ep31f03' }])}`) + dock(btn('Criar campanha', go('ep31f02'), 'primary', 'plus')), 'creator');
def('ep31f02', head('Nova campanha', { close: true }) + body(`${field('Nome', 'Close novembro')}${list([{ i: 'tag', t: 'Oferta vinculada', s: 'Close mensal' }])}<h3>Canal</h3>${chips(['Direct', 'Link', 'Afiliado'])}${field('Meta (opcional)', '', 'ex.: 20 compras')}`) + dock(btn('Criar campanha', go('ep31f03'), 'primary')), 'creator');
def('ep31f03', head('Close novembro') + body(`${stats([['42', 'cliques'], ['7', 'compras'], ['R$ 209', 'receita']])}<div class="balance"><small>Cliques por dia</small>${chart([18, 40, 30, 62, 55, 78, 90])}</div>${meter('Direct', '4 compras', 80)}${meter('Link', '2 compras', 45)}${meter('Afiliado', '1 compra', 22)}`) + dock(btn('Pegar link', go('ep31f05'), 'primary', 'link') + btn('Empurrar no privado', go('ep31f04'), 'ghost', 'chat') + btn('Pausar campanha', toast('Campanha pausada'), 'text')), 'creator');
def('ep31f04', head('Enviar no privado') + body(`<div class="to">${ico('users')}<span>para <b>quem já conversa com você</b></span></div>${area('Mensagem', 'abri vaga no close, quer ver?', 'escreva…')}<div class="offer-card">${star('md')}<span><b>Close mensal</b><small>abre o pagamento dentro da conversa</small></span></div>${note('lock', 'A oferta vai só no privado. Nada de loja na capa pública.')}`) + dock(btn('Enviar oferta no Direct', go('ep03f02') + toast('Oferta enviada'), 'primary', 'send')), 'creator');
def('ep31f05', head('Link da campanha') + body(`${qr(57)}<div class="linkbox"><span>clozzy.app/c/nov-close</span>${ib('copy', 'Copiar', toast('Link copiado'))}</div>${card(`<div class="kv"><span>campanha</span><b>Close novembro</b></div><div class="kv"><span>canal</span><b>link</b></div>`)}${hint('Rastreia o canal e a campanha.')}`) + dock(btn('Copiar link', toast('Link copiado'), 'primary', 'copy')), 'creator');

/* ================= EP32 · idade ================= */
def('ep32f01', body(`<div class="hero-mark">${brand('simbolo-preto-transparente', 'symbol', 'Clozzy')}</div>${title('Você tem 18 anos<br>ou mais?', 'O Clozzy é só para adultos. A gente pergunta uma vez por aparelho.')}`, 'center') + dock(btn('Tenho 18 ou mais', go('ep01f01'), 'primary') + btn('Sair', toast('Até a próxima'), 'text')));
