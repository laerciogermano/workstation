# Gera index.html (páginas 960x540) — rodar: python3 build.py ; PDF via Chrome headless
NAVY,BLUE,CYAN,DEEP,GRAY,ICE='#061831','#0057F2','#10AEFB','#001957','#E5E8EE','#EAF2FF'
def lum(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    c=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in c]
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b):
    x,y=sorted([lum(a),lum(b)],reverse=True); return (x+.05)/(y+.05)
def cmyk(h):
    r,g,b=[int(h[i:i+2],16)/255 for i in (1,3,5)];k=1-max(r,g,b)
    if k==1:return '0 0 0 100'
    return ' '.join(str(round(100*v)) for v in ((1-r-k)/(1-k),(1-g-k)/(1-k),(1-b-k)/(1-k),k))
def hsl(h):
    import colorsys
    r,g,b=[int(h[i:i+2],16)/255 for i in (1,3,5)];H,L,S=colorsys.rgb_to_hls(r,g,b)
    return f'{round(H*360)}° {round(S*100)}% {round(L*100)}%'
def rgb(h):return ' '.join(str(int(h[i:i+2],16)) for i in (1,3,5))

DOCS={}
def start(key,title):
    global pages,N,FOOT
    pages=[];N=[0];FOOT=title;DOCS[key]=pages
def pg(sec,body,cls=''):
    N[0]+=1;n=N[0]
    if cls=='cover': pages.append(f'<section class="pg cover">{body}</section>');return
    pages.append(f'<section class="pg {cls}"><header><b>FORNETECH</b><span>{sec}</span></header>{body}<footer><span>{FOOT} · Versão 1.0</span><span>{n:02d}</span></footer></section>')
def T(eye,title,lead=''):
    return f'<div class="eye">{eye}</div><h2>{title}</h2>'+(f'<p class="lead">{lead}</p>' if lead else '')
def I(n,st=''):return f'<img src="assets/{n}.png" style="{st}" alt="">'
def cover(title,sub):
    pg('',f'''<div class="cv-l">{I('logo-t','width:430px')}<div class="tag">Fornecimento de produtos e soluções tecnológicas <em>B2B</em></div></div>
<div class="cv-b"><div><h1>{title}</h1><p>{sub}</p></div><div class="meta"><span>Versão 1.0</span><span>Dezembro de 2026</span></div></div>''','cover')
def toc(items):
    pg('Sumário',T('Conteúdo','Sumário')+'<div class="toc">'+''.join(f'<div><i>{it[0]}</i><b>{it[1]}</b><span>{it[2]}</span><em>@PG{it[0]}@</em></div>' for it in items)+'</div>')
def close():
    pg('',f'''<div class="end">{I("logo-branco-t","width:340px")}<p>fornetech.com.br</p></div>''','')
    pages[-1]=pages[-1].replace('<section class="pg ">','<section class="pg endp">')

# ===== DOCUMENTO 1: IDENTIDADE VISUAL =====
start('iv','Identidade visual')
cover('Identidade visual','Logotipo, cor, tipografia, imagem e layout')
toc([('01','Logotipo','Versões, anatomia, proteção, tamanhos, responsivo e tema claro/escuro','' ),('02','Cor','Paleta, papéis, status, impressão e contraste',''),('03','Tipografia','Família tipográfica e hierarquia',''),('04','Elementos gráficos','Símbolo, filete, cantos e ícones',''),('05','Imagem e movimento','Fotografia e princípios de animação',''),('06','Layout e tokens','Grade, espaçamento e design tokens',''),('07','Governança','Arquivos, versões e histórico','')])
# 4 versão principal
pg('01 Logotipo',T('01 · Logotipo','Versão principal','O logotipo combina símbolo e nome. É a forma preferencial de assinatura da marca e deve ser usada sempre que o espaço permitir.')+f'<div class="stage" style="height:310px">{I("logo-t","width:520px")}</div>')
# 5 anatomia
pg('01 Logotipo',T('01 · Logotipo','Anatomia')+f'''<div class="anat"><div class="al"><i style="width:134px"></i><span>1 · Símbolo</span></div><div class="al" style="left:204px"><i style="width:320px"></i><span>2 · Nome</span></div>{I("logo-t","width:524px;margin-top:34px")}</div>
<div class="three" style="margin-top:34px"><div><h5>1 · Símbolo</h5><p>Dois F em itálico sobrepostos. O traço de cima vai do ciano ao azul; o de baixo, do azul ao azul profundo.</p></div><div><h5>2 · Nome</h5><p>FORNETECH em caixa-alta, sans-serif pesada. FORNE em navy e TECH em azul.</p></div><div><h5>Leitura</h5><p>O símbolo pode ser usado isolado em ícones, avatares e favicon.</p></div></div>''')
# 6 área de proteção
pg('01 Logotipo',T('01 · Logotipo','Área de proteção','Mantenha ao redor do logotipo um espaço livre equivalente à altura da letra F do nome (x). Nenhum texto, imagem ou elemento gráfico pode entrar nessa área.')+f'<div class="stage" style="height:300px;background:#fff"><div class="clr"><u class="a"><b>x</b></u><u class="b"><b>x</b></u><u class="c"><b>x</b></u><u class="d"><b>x</b></u>{I("logo-t","width:400px;display:block")}</div></div>')
# 7 tamanho mínimo
pg('01 Logotipo',T('01 · Logotipo','Tamanho mínimo','Abaixo destes valores o logotipo perde legibilidade. Nesses casos, use apenas o símbolo.')+f'''<div class="min"><div>{I("logo-t","width:140px")}<h5>Logotipo</h5><p>140 px · 35 mm</p></div><div>{I("simbolo-t","width:36px")}<h5>Símbolo</h5><p>24 px · 6 mm</p></div><div><div class="app">{I("simbolo-t","width:20px")}</div><h5>Ícone de aplicativo</h5><p>Símbolo centralizado, margem de 25%</p></div></div><p class="cap">Valores de referência para tela (px) e impressão (mm). Em ampliações não há limite máximo.</p>''')
# 8 versões
pg('01 Logotipo',T('01 · Logotipo','Versões')+f'''<div class="vers"><figure><div class="v" style="background:#fff">{I("logo-t","width:150px")}</div><figcaption>Positiva · fundos claros</figcaption></figure><figure><div class="v" style="background:{NAVY}">{I("logo-branco-t","width:150px")}</div><figcaption>Negativa · fundo navy</figcaption></figure><figure><div class="v" style="background:{BLUE}">{I("logo-branco-t","width:150px")}</div><figcaption>Negativa · fundo azul</figcaption></figure><figure><div class="v" style="background:#fff">{I("logo-navy-t","width:150px")}</div><figcaption>Monocromática · navy</figcaption></figure><figure><div class="v" style="background:{NAVY}">{I("simbolo-branco-t","width:60px")}</div><figcaption>Símbolo · negativo</figcaption></figure><figure><div class="v" style="background:#fff"><div class="app" style="width:76px;height:76px;border-radius:18px">{I("simbolo-branco-t","width:40px")}</div></div><figcaption>Ícone de aplicativo</figcaption></figure></div>
<p class="cap">Em fundos escuros ou coloridos use as versões monocromáticas brancas. As versões coloridas só sobre branco ou azul-gelo.</p>''')
# 9 incorretos
bad=[('transform:scaleX(1.45)','Não distorcer'),('transform:rotate(-9deg)','Não girar'),('filter:hue-rotate(110deg)','Não alterar as cores'),('filter:drop-shadow(3px 4px 3px rgba(0,0,0,.55))','Não aplicar sombra ou efeitos'),('opacity:.3','Não reduzir a opacidade'),('bg','Não usar sobre fundo sem contraste')]
cells=''
for s,t in bad:
    if s=='bg': cells+=f'<figure><div class="v" style="background:#1E4FB8">{I("logo-t","width:130px")}</div><figcaption><s></s>{t}</figcaption></figure>'
    else: cells+=f'<figure><div class="v" style="background:#fff">{I("logo-t","width:130px;"+s)}</div><figcaption><s></s>{t}</figcaption></figure>'
pg('01 Logotipo',T('01 · Logotipo','Usos incorretos')+f'<div class="vers bad">{cells}</div>')
# 10 paleta
def sw(n,h,use,txt='#fff'):
    return f'<div class="sw"><div class="c" style="background:{h};{"outline:1px solid #DCE1EA;" if h in("#FFFFFF",ICE) else ""}"></div><h5>{n}</h5><dl><dt>HEX</dt><dd>{h}</dd><dt>RGB</dt><dd>{rgb(h)}</dd><dt>HSL</dt><dd>{hsl(h)}</dd></dl><p>{use}</p></div>'
pg('02 Cor',T('02 · Cor','Paleta','O azul assume o protagonismo. Navy e azul sustentam a marca; ciano e azul profundo apoiam a composição.')+'<div class="sws">'+sw('Navy',NAVY,'Primária. Texto, fundos escuros.')+sw('Azul FORNE',BLUE,'Primária. TECH, botões, destaques.')+sw('Ciano',CYAN,'Apoio. Brilhos e realces sobre navy.')+sw('Azul profundo',DEEP,'Apoio. Sombras do símbolo, hover.')+sw('Azul-gelo',ICE,'Neutra. Fundos de seção.')+'</div><div class="prop"><i style="flex:50;background:#fff;outline:1px solid #DCE1EA"></i><i style="flex:20;background:'+NAVY+'"></i><i style="flex:15;background:'+BLUE+'"></i><i style="flex:8;background:'+CYAN+'"></i><i style="flex:7;background:'+DEEP+'"></i></div><p class="cap">Proporção de uso: branco 50 · navy 20 · azul 15 · ciano 8 · azul profundo 7. Fora do símbolo, as aplicações usam cores chapadas.</p>')
# 11 impressão
rowsP=''.join(f'<tr><td><i style="background:{h}"></i>{n}</td><td>{h}</td><td>{cmyk(h)}</td><td>A definir</td></tr>' for n,h in [('Navy',NAVY),('Azul FORNE',BLUE),('Ciano',CYAN),('Azul profundo',DEEP),('Azul-gelo',ICE)])
pg('02 Cor',T('02 · Cor','Valores para impressão','Os valores CMYK abaixo são conversões de referência a partir do HEX. Devem ser conferidos em prova com o fornecedor antes da produção, e o Pantone deve ser registrado aqui.')+f'<table class="tb"><tr><th>Cor</th><th>HEX</th><th>CMYK (referência)</th><th>Pantone</th></tr>{rowsP}</table>')
# 12 contraste
pairs=[('#FFFFFF',NAVY),('#FFFFFF',BLUE),(NAVY,'#FFFFFF'),(BLUE,'#FFFFFF'),(NAVY,ICE),(BLUE,ICE),(CYAN,NAVY),(CYAN,'#FFFFFF')]
def lv(r):return 'AAA' if r>=7 else 'AA' if r>=4.5 else 'AA texto grande' if r>=3 else 'Reprovado'
cc=''
for fg,bg in pairs:
    r=cr(fg,bg);ok=r>=4.5;cc+=f'<div class="ct"><div class="aa" style="background:{bg};color:{fg};{"outline:1px solid #DCE1EA" if bg=="#FFFFFF" else ""}">Aa</div><div><b>{r:.1f}:1</b><span class="{"ok" if ok else "no"}">{lv(r)}</span><small>{fg} sobre {bg}</small></div></div>'
pg('02 Cor',T('02 · Cor','Combinações e contraste','Razões calculadas segundo WCAG 2.1. Texto corrente exige no mínimo 4,5:1; texto grande (a partir de 24 px, ou 19 px em negrito), 3:1.')+f'<div class="cts">{cc}</div><p class="cap">O ciano não deve ser usado como texto sobre branco: só sobre navy, ou como ícone e elemento gráfico.</p>')
# 13 tipografia
pg('03 Tipografia',T('03 · Tipografia','Inter','Uma única família sans-serif, em pesos distintos, cobre toda a comunicação em tela e impressos. Na ausência da fonte, use Segoe UI, Helvetica Neue ou Arial, nessa ordem.')+'''<div class="ty"><div class="big">Aa</div><div class="sc"><div><small>Título 1 · Bold 700 · 40/48</small><p style="font-size:30px;font-weight:700;letter-spacing:-.02em">Produtos e soluções B2B.</p></div><div><small>Título 2 · Semibold 600 · 24/32</small><p style="font-size:20px;font-weight:600">Soluções sob medida para cada operação</p></div><div><small>Subtítulo · Medium 500 · 16/24</small><p style="font-size:14px;font-weight:500">Parceria estratégica para o crescimento sustentável</p></div><div><small>Texto · Regular 400 · 12/18</small><p style="font-size:12px">Fornecimento de tecnologia com atendimento próximo e entregas previsíveis.</p></div><div><small>Legenda · Medium 500 · 10/14 · caixa-alta</small><p style="font-size:10px;font-weight:500;letter-spacing:.14em">FORNETECH · TECNOLOGIA</p></div></div></div>''')
exec(open('extra_iv.py').read())
exec(open('extra_iv2.py').read())
close()

# ===== DOCUMENTO 2: MANUAL DA MARCA =====
start('mm','Manual da marca')
cover('Manual da marca','Plataforma, voz e aplicações')
toc([('01','Plataforma da marca','Propósito, público, valores, personalidade e mensagens',''),('02','Voz e mensagens','Tom de voz, vocabulário, canais e exemplos',''),('03','Aplicações','Papelaria, apresentações, vestuário, brindes, redes sociais, LinkedIn e site',''),('04','Acessibilidade e inclusão','Cor, texto, imagem e movimento para todos',''),('05','Governança','Aprovação, fluxo, perguntas frequentes e contato','')])
exec(open('extra_mm1.py').read())
exec(open('extra_mm1b.py').read())
# 14 papelaria
pg('03 Aplicações',T('03 · Aplicações','Papelaria')+f'''<div class="tbl"><figure><div class="art" style="width:300px;height:190px;background:{NAVY}">{I("logo-branco-t","position:absolute;left:24px;top:24px;width:120px")}<span class="w">fornetech.com.br</span></div></figure><figure><div class="art" style="width:300px;height:190px;background:#fff;outline:1px solid #DCE1EA">{I("logo-t","position:absolute;left:24px;top:24px;width:110px")}<div class="ci"><b>Nome Sobrenome</b><span>Gerente de Contas</span><span>nome@fornetech.com.br</span><span>+55 11 0000-0000</span></div></div></figure><figure><div class="art" style="width:190px;height:190px;background:{BLUE}">{I("simbolo-branco-t","position:absolute;left:50%;top:50%;width:84px;transform:translate(-50%,-50%)")}</div></figure></div>
<div class="caps"><div><b>Cartão de visita · frente</b>85 × 55 mm · navy chapado</div><div><b>Cartão de visita · verso</b>85 × 55 mm · papel branco fosco</div><div><b>Adesivo / lacre</b>Símbolo branco sobre azul FORNE</div></div>''')
# 15 apresentação
pg('03 Aplicações',T('03 · Aplicações','Apresentações e documentos')+f'''<div class="tbl"><figure><div class="art" style="width:372px;height:209px;background:{NAVY}">{I("logo-branco-t","position:absolute;left:28px;top:26px;width:110px")}<div class="tx"><small>Proposta comercial</small><h3>Fornecimento de produtos e soluções tecnológicas <em>B2B</em>.</h3></div></div></figure><figure><div class="art" style="width:372px;height:209px;background:#fff;outline:1px solid #DCE1EA">{I("logo-t","position:absolute;left:28px;top:26px;width:96px")}<div class="tx dk"><small>01 · Visão geral</small><h3>Do diagnóstico à entrega, uma só parceira.</h3></div><i style="position:absolute;left:28px;bottom:0;width:44px;height:5px;background:{BLUE}"></i></div></figure></div>
<div class="caps"><div><b>Slide de capa</b>16:9 · fundo navy chapado, uma palavra em ciano</div><div><b>Slide de conteúdo</b>16:9 · fundo branco, filete azul na base</div></div>''')
# 16 social
def post(bg,fg,txt,logo,acc):
    return f'<div class="art post" style="background:{bg};color:{fg}">{I(logo,"position:absolute;left:18px;top:18px;width:70px")}<div class="tx{" dk" if fg==NAVY else ""}"><h3>{txt}</h3></div></div>'
pg('03 Aplicações',T('03 · Aplicações','Redes sociais')+f'''<div class="soc">{post(NAVY,"#fff","Fornecimento de produtos e soluções tecnológicas <em>B2B</em>.","logo-branco-t",CYAN)}{post(ICE,NAVY,"Infraestrutura que acompanha o seu <em class=b>crescimento.</em>","logo-t",BLUE)}{post(BLUE,"#fff","Entrega rápida. Resultado sólido.","logo-branco-t","#fff")}<div class="art story" style="background:{NAVY}">{I("simbolo-branco-t","position:absolute;left:16px;top:16px;width:34px")}<div class="tx"><h3>Fale com um especialista</h3></div><span class="cta">Saiba mais</span></div></div>
<div class="caps"><div><b>Feed · variação 1</b>1080 × 1080 px · navy</div><div><b>Feed · variação 2</b>1080 × 1080 px · azul-gelo</div><div><b>Feed · variação 3</b>1080 × 1080 px · azul</div><div><b>Stories</b>1080 × 1920 px · área segura</div></div>''')
# 17 digital
pg('03 Aplicações',T('03 · Aplicações','Ambiente digital')+f'''<div class="dig"><div class="web"><div class="bar2"><i></i><i></i><i></i></div><div class="nav">{I("logo-t","width:92px")}<span>Soluções</span><span>Sobre</span><span>Contato</span><b>Fale conosco</b></div><div class="hero">{I("simbolo-branco-t","position:absolute;right:30px;bottom:-20px;width:180px;opacity:1")}<h3>Fornecimento de produtos e soluções tecnológicas <em>B2B</em>.</h3><b>Conheça as soluções</b></div></div>
<div class="side"><div class="avs"><div class="ic" style="background:{NAVY}">{I("simbolo-branco-t","width:22px")}</div><div class="ic" style="background:#fff;outline:1px solid #DCE1EA">{I("simbolo-t","width:22px")}</div><div class="ic" style="background:{BLUE}">{I("simbolo-branco-t","width:22px")}</div></div><h5>Avatar e favicon</h5><p>Use o símbolo centralizado em fundo navy, branco ou azul, nunca o logotipo completo.</p><h5>Botões</h5><div class="bts"><span style="background:{BLUE};color:#fff">Primário</span><span style="background:{NAVY};color:#fff">Escuro</span><span style="border:2px solid {BLUE};color:{BLUE}">Secundário</span></div><p>Cantos de 8 px, texto em Inter Semibold.</p></div></div>
<div class="caps" style="margin-top:10px"><div><b>Topo</b>Fundo branco, botão primário</div><div><b>Hero</b>Fundo navy, título de 1 frase, uma palavra em ciano</div><div><b>Conteúdo</b>Cartões azul-gelo com ícone de traço</div><div><b>Rodapé</b>Navy, logotipo branco</div></div>''')
exec(open('extra_apps.py').read())
exec(open('extra_mm2.py').read())
close()

css='''
@font-face{font-family:Inter;font-weight:100 900;src:url(assets/fonts/inter-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+1E00-1EFF}
@font-face{font-family:Inter;font-weight:100 900;src:url(assets/fonts/inter-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2122,U+2212}
@page{size:960px 540px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,"Segoe UI","Helvetica Neue",Arial,sans-serif;color:@@N;background:#D9DDE4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:960px;height:540px;background:#fff;position:relative;overflow:hidden;margin:0 auto 24px;padding:0 54px;page-break-after:always;break-after:page}
@media print{body{background:#fff}.pg{margin:0}}
header{display:flex;justify-content:space-between;padding:26px 0 10px;border-bottom:1px solid #D5DAE3;font-size:8px;letter-spacing:.16em;text-transform:uppercase}
header b{font-weight:800}header span{color:#8A94A8}
footer{position:absolute;left:54px;right:54px;bottom:22px;display:flex;justify-content:space-between;font-size:8px;color:#8A94A8}
.eye{margin-top:34px;font-size:8px;letter-spacing:.16em;text-transform:uppercase;color:@@B;font-weight:600}
h2{font-size:25px;font-weight:600;letter-spacing:-.01em;margin-top:8px}
.lead{font-size:11px;line-height:1.65;color:#4A5570;max-width:640px;margin-top:10px}
.cap{font-size:9px;color:#6B7690;margin-top:16px;max-width:700px;line-height:1.6}
h5{font-size:8px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:@@N;margin-bottom:6px}
.pg p{font-size:10px;line-height:1.6;color:#4A5570}
em{font-style:normal;color:@@B}
.cover{background:#fff;padding:0 70px;display:block}
.cv-l{position:absolute;left:70px;top:110px}.cv-l .tag{margin-top:26px;font-size:15px;font-weight:500;color:@@N}
.cv-b{position:absolute;left:70px;right:70px;bottom:60px;border-top:1px solid #8A94A8;padding-top:22px;display:flex;justify-content:space-between;align-items:flex-end}
.cv-b h1{font-size:24px;font-weight:600}.cv-b p{font-size:10px;color:#6B7690;margin-top:6px}.meta{font-size:9px;color:#6B7690;display:flex;gap:28px}
.toc{margin-top:20px;border-top:1px solid #D5DAE3}.toc div{display:grid;grid-template-columns:44px 210px 1fr 30px;align-items:center;padding:6px 0;border-bottom:1px solid #D5DAE3;font-size:10px}
.toc i{font-style:normal;color:@@B;font-size:8px;font-weight:600}.toc b{font-size:12px;font-weight:600}.toc span{color:#6B7690;font-size:9px}.toc em{color:#8A94A8;font-size:9px;text-align:right}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:36px;margin-top:34px}.sig{font-size:14px!important;font-weight:600;color:@@N!important}
.rows{margin-top:26px;border-top:1px solid #8A94A8}.rows div{display:grid;grid-template-columns:150px 1fr;padding:13px 0;border-bottom:1px solid #E1E5EC;font-size:10px}.rows b{font-weight:600}.rows span{color:#4A5570}
.stage{margin-top:24px;border:1px solid #DCE1EA;display:flex;align-items:center;justify-content:center;background:#fff}
.anat{position:relative;margin-top:26px;height:130px;display:flex;justify-content:center}.anat>img{position:absolute;left:204px}
.al{position:absolute;left:204px;top:0}.al i{display:block;height:6px;border:1px solid @@N;border-bottom:none;margin-bottom:5px}.al span{font-size:8px;letter-spacing:.12em;text-transform:uppercase;font-weight:600}
.anat .al:first-child{left:204px}.anat .al:nth-child(2){left:358px!important}
.clr{position:relative;padding:62px;border:1px dashed @@C}.clr u{position:absolute;width:62px;height:62px;background:rgba(16,174,251,.12);outline:1px solid @@C;text-decoration:none;display:flex;align-items:center;justify-content:center}.clr u b{font-size:11px;color:@@B;font-weight:600}
.clr .a{left:-1px;top:-1px}.clr .b{right:-1px;top:-1px}.clr .c{left:-1px;bottom:-1px}.clr .d{right:-1px;bottom:-1px}
.min{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:40px;margin-top:40px;border-top:1px solid #8A94A8;padding-top:34px;align-items:end}.min h5{margin-top:18px}
.app{width:44px;height:44px;border-radius:11px;background:@@N;display:flex;align-items:center;justify-content:center}.min .app{margin-bottom:0}
.vers{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:24px}.vers .v{height:120px;border:1px solid #DCE1EA;display:flex;align-items:center;justify-content:center}
figcaption{font-size:8px;letter-spacing:.1em;text-transform:uppercase;color:#6B7690;margin-top:8px;display:flex;align-items:center;gap:6px}figcaption s{width:8px;height:2px;background:#D6203A}
.sws{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-top:22px}.sw .c{height:104px;margin-bottom:12px}
.sw dl{display:grid;grid-template-columns:30px 1fr;font-size:8px;row-gap:3px;color:#4A5570}.sw dt{color:#8A94A8}.sw dd{font-weight:500}.sw p{margin-top:8px;font-size:8px!important}
.prop{display:flex;height:6px;margin-top:20px}
.tb{width:100%;border-collapse:collapse;margin-top:24px;font-size:10px}.tb th{text-align:left;font-size:8px;letter-spacing:.12em;text-transform:uppercase;color:#8A94A8;font-weight:500;padding:8px 0;border-bottom:1px solid #8A94A8}.tb td{padding:9px 0;border-bottom:1px solid #E1E5EC}.tb td i{display:inline-block;width:10px;height:10px;margin-right:10px;vertical-align:-1px;outline:1px solid #DCE1EA}
.cts{display:grid;grid-template-columns:repeat(4,1fr);gap:18px 14px;margin-top:22px}.ct{display:flex;gap:10px;align-items:center}.aa{width:44px;height:44px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex:none}
.ct b{display:block;font-size:12px;font-weight:600}.ct span{display:block;font-size:7px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}.ok{color:#157A3A}.no{color:#C0262D}.ct small{display:block;font-size:7px;color:#8A94A8;margin-top:2px}
.ty{display:grid;grid-template-columns:200px 1fr;gap:30px;margin-top:20px}.big{font-size:150px;font-weight:700;letter-spacing:-.04em;line-height:1;color:@@N}
.sc>div{padding:9px 0;border-bottom:1px solid #E1E5EC}.sc small{display:block;font-size:7px;letter-spacing:.12em;text-transform:uppercase;color:#8A94A8;margin-bottom:5px}.sc p{color:@@N!important;line-height:1.3!important}
.tbl{display:flex;gap:26px;margin-top:22px;background:#F2F4F8;padding:34px;align-items:center;justify-content:center}.art{position:relative;overflow:hidden}
.art .w{position:absolute;left:24px;bottom:20px;font-size:7px;color:#9FB2D6;letter-spacing:.06em}
.ci{position:absolute;left:24px;bottom:22px;font-size:7px;line-height:1.7;color:#4A5570}.ci b{display:block;color:@@N;font-size:9px;font-weight:600}.ci span{display:block}
.caps{display:flex;gap:26px;margin-top:14px;font-size:8px;color:#6B7690}.caps div{flex:1;line-height:1.5}.caps b{display:block;color:@@N;font-size:8px;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
.tx{position:absolute;left:28px;right:28px;bottom:26px;color:#fff}.tx small{display:block;font-size:7px;letter-spacing:.14em;text-transform:uppercase;color:#9FB2D6;margin-bottom:8px}.tx h3{font-size:19px;font-weight:600;line-height:1.2;letter-spacing:-.01em}.tx em{color:@@C}.tx.dk{color:@@N}.tx.dk small{color:@@B}.tx.dk em{color:@@B}
.soc{display:flex;gap:16px;margin-top:22px;background:#F2F4F8;padding:28px;align-items:flex-end;justify-content:center}.post{width:168px;height:168px}.post .tx{left:18px;right:18px;bottom:18px}.post h3{font-size:13px}.post em.b{color:@@B}
.story{width:112px;height:200px}.story .tx{left:14px;right:14px;bottom:50px}.story h3{font-size:12px}.cta{position:absolute;left:14px;right:14px;bottom:14px;height:22px;background:#fff;color:@@N;font-size:7px;font-weight:600;display:flex;align-items:center;justify-content:center}
.dig{display:grid;grid-template-columns:1.9fr 1fr;gap:28px;margin-top:22px}.web{background:#fff;box-shadow:0 0 0 1px #D5DAE3}.bar2{height:20px;background:#EEF1F6;display:flex;align-items:center;gap:5px;padding:0 10px}.bar2 i{width:6px;height:6px;border-radius:50%;background:#C9CED8}
.nav{display:flex;align-items:center;gap:18px;padding:14px 20px;font-size:8px;color:#4A5570}.nav img{margin-right:auto}.nav b{background:@@B;color:#fff;padding:6px 12px;border-radius:6px;font-weight:600}
.hero{background:@@N;height:180px;position:relative;overflow:hidden;padding:46px 30px}.hero h3{font-size:24px;line-height:1.2;color:#fff;font-weight:600;max-width:300px}.hero em{color:@@C}.hero b{display:inline-block;margin-top:20px;background:@@B;color:#fff;padding:9px 18px;font-size:9px;border-radius:6px}
.side h5{margin-top:20px}.avs{display:flex;gap:12px}.ic{width:54px;height:54px;border-radius:14px;display:flex;align-items:center;justify-content:center}.bts{display:flex;gap:8px;margin:2px 0 8px}.bts span{font-size:8px;font-weight:600;padding:8px 12px;border-radius:8px}

.gx{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:24px}.gx .g{height:250px;border:1px solid #DCE1EA;display:flex;align-items:center;justify-content:center}.gx figcaption{text-transform:none;letter-spacing:0;line-height:1.5;align-items:flex-start;font-size:8px}
.ics{flex-wrap:wrap;gap:14px 16px;padding:14px;align-content:center}.ics div{width:54px;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:7px;color:#4A5570}
.four{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-top:26px;border-top:1px solid #8A94A8;padding-top:20px}.four i{font-style:normal;color:@@B;font-size:8px;font-weight:600}.four h4{font-size:14px;font-weight:600;margin:8px 0 6px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:30px}.do,.dont{padding:18px 20px;background:#F2F4F8;border-top:3px solid @@B}.dont{border-top-color:#8A94A8}.do ul,.dont ul{list-style:none;margin-top:8px}.do li,.dont li{font-size:10px;padding:6px 0;border-bottom:1px solid #E1E5EC;color:#2A3650}
.tone{display:grid;grid-template-columns:repeat(2,1fr);gap:18px 36px;margin-top:26px}.tone>div{border-top:1px solid #8A94A8;padding-top:14px}.tone h4{font-size:14px;font-weight:600;margin-bottom:6px}.tone blockquote{margin-top:10px;padding-left:12px;border-left:2px solid @@B;font-size:11px;font-weight:500;color:@@N;line-height:1.5}
.pairs{display:grid;grid-template-columns:1fr 1fr;gap:10px 16px;margin-top:24px}.pairs>div{padding:16px 18px;font-size:12px;font-weight:500;line-height:1.45;min-height:70px}.pairs small{display:block;font-size:7px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:6px;font-weight:700}.no2{background:#F2F4F8;color:#6B7690}.no2 small{color:#C0262D}.ok2{background:@@N;color:#fff}.ok2 small{color:@@C}
.chk{display:grid;grid-template-columns:1fr 1fr;gap:0 40px;margin-top:22px}.chk div{display:flex;gap:12px;align-items:center;padding:13px 0;border-bottom:1px solid #E1E5EC;font-size:10px}.chk i{width:12px;height:12px;border:1.5px solid @@B;flex:none}

.ves{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:22px}.tee{position:relative;height:210px;background:#F2F4F8;display:flex;align-items:center;justify-content:center}.tee img{position:absolute}
.mug{display:flex;align-items:center}.mb{width:120px;height:140px;display:flex;align-items:center;justify-content:center;border-radius:6px 6px 12px 12px}.mh{width:36px;height:70px;border:9px solid;border-left:none;border-radius:0 40px 40px 0;margin-left:-3px}
.eco{position:relative;margin-top:30px}.bag{width:130px;height:150px;background:#DDE1E8;display:flex;align-items:center;justify-content:center}.hdl{position:absolute;left:50%;top:-34px;width:60px;height:48px;border:6px solid #C9CED8;border-bottom:none;border-radius:40px 40px 0 0;transform:translateX(-50%)}
.nb{width:104px;height:146px;display:flex;align-items:center;justify-content:center;position:relative;border-radius:3px 8px 8px 3px}.nb i{position:absolute;left:10px;top:0;bottom:0;width:3px;background:rgba(255,255,255,.35)}
.lin{display:grid;grid-template-columns:1.5fr 1fr;gap:22px;margin-top:16px;background:#F2F4F8;padding:18px;align-items:start}.card{background:#fff;box-shadow:0 0 0 1px #D5DAE3}.lcov{height:104px;background:@@N;position:relative;overflow:hidden}.lcov .tg{position:absolute;left:30px;bottom:20px;color:#fff;font-size:15px;font-weight:600}.tg em{color:@@C}
.pf{display:flex;align-items:center;gap:12px;padding:12px 18px 16px;position:relative}.av2{width:56px;height:56px;margin-top:-34px;border:3px solid #fff;display:flex;align-items:center;justify-content:center;border-radius:6px;flex:none}.pf b{font-size:12px;display:block}.pf span{font-size:8px;color:#6B7690}.lb{margin-left:auto;font-style:normal;background:@@B;color:#fff;font-size:8px;font-weight:600;padding:6px 14px;border-radius:14px}
.pst .ph{display:flex;gap:8px;align-items:center;padding:10px}.av3{width:30px;height:30px;display:flex;align-items:center;justify-content:center;border-radius:4px}.pst b{font-size:10px;display:block}.pst .ph span{font-size:7px;color:#6B7690}.pst p{padding:0 10px 8px;font-size:9px}.pimg{height:70px}
.site{margin-top:12px;border:1px solid #D5DAE3}.s1{display:flex;align-items:center;gap:16px;padding:10px 18px;font-size:8px;color:#4A5570}.s1 img{margin-right:auto}.s1 b,.s2 b,.s4 b{background:@@B;color:#fff;padding:6px 12px;border-radius:6px;font-weight:600;font-size:8px}
.s2{background:@@N;padding:14px 30px 16px}.s2 h3{color:#fff;font-size:20px;font-weight:600;max-width:340px;line-height:1.2}.s2 em{color:@@C}.s2 b{display:inline-block;margin-top:12px}
.s3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:10px 18px}.s3>div{background:@@I;padding:12px 14px;border-radius:8px}.s3 i{display:block;width:16px;height:16px;border:1.6px solid @@B;border-radius:4px;margin-bottom:6px}.s3 h4{font-size:10px;font-weight:600}.s3 p{font-size:8px!important}
.s4{background:@@B;display:flex;justify-content:space-between;align-items:center;padding:12px 20px;color:#fff;font-size:11px;font-weight:600}.s4 b{background:#fff;color:@@N}
.s5{background:@@N;display:flex;justify-content:space-between;align-items:center;padding:10px 20px;color:#9FB2D6;font-size:7px}

.qs{display:grid;grid-template-columns:1fr 1fr;gap:0;margin-top:22px;border-top:1px solid #8A94A8}.qs>div{padding:18px 22px 18px 0;border-bottom:1px solid #E1E5EC}.qs>div:nth-child(even){padding-left:22px;border-left:1px solid #E1E5EC}
.tiers{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:24px}.tv{border:1px solid #DCE1EA;display:flex;align-items:center;justify-content:center;margin-bottom:12px}.fv{width:22px;height:22px;background:@@N;display:flex;align-items:center;justify-content:center;border-radius:4px}
.themes{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px}.th{padding:16px 20px;height:128px}.th .thh{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}.th .thh b{font-size:8px;padding:5px 12px;border-radius:6px}.th h3{font-size:15px;font-weight:600}.th p{font-size:9px!important}
.sts{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:22px}.stc{height:70px;margin-bottom:12px}.sts small{display:block;font-size:8px;color:#8A94A8;margin-top:6px}
.ph3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:22px}.ph{height:150px;margin-bottom:12px;display:flex;align-items:flex-end;padding:12px;font-size:8px;color:#4A5570;font-weight:500}
.mo{display:grid;grid-template-columns:1.2fr 1fr;gap:34px;margin-top:22px;align-items:start}.mt{padding-top:6px}.bar1{position:relative;height:12px;margin:18px 0 0;background:#F2F4F8}.bar1 span{position:absolute;top:0;bottom:0}.bar1 b{position:absolute;left:0;top:-14px;font-size:8px;font-weight:600;color:@@N}.axis{display:flex;justify-content:space-between;color:#8A94A8;margin-top:4px}.mt>div:first-child{display:none}
.gr{display:grid;grid-template-columns:1.6fr 1fr;gap:34px;margin-top:22px}.grid12{display:grid;grid-template-columns:repeat(12,1fr);gap:6px;height:170px;background:#F2F4F8;padding:0 14px}.grid12 i{background:rgba(16,174,251,.22)}.sp div{display:flex;align-items:center;gap:10px;font-size:8px;color:#4A5570;padding:5px 0}.sp i{display:block;height:8px;background:@@B}
.tk{display:grid;grid-template-columns:1.2fr 1fr;gap:28px;margin-top:0}.tk pre{background:@@N;color:#C9D6EE;font-size:8.5px;line-height:1.6;padding:16px 18px;margin-top:24px;font-family:Menlo,Consolas,monospace}.tk code{font-family:Menlo,Consolas,monospace;font-size:9px;color:@@B}.tk .tb{margin-top:24px}
.okc{color:#157A3A;font-weight:600}.pdc{color:#B26A00;font-weight:600}
.vp{margin-top:18px;background:@@N;padding:16px 22px}.vp h5{color:@@C}.vp p{color:#fff!important;font-size:12px!important;font-weight:500;max-width:none}
.arq{margin-top:22px;display:flex;flex-direction:column;gap:10px}.arq small{display:block;font-size:7px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;margin-bottom:6px;opacity:.8}.a1{background:@@N;color:#fff;padding:16px 22px;font-size:15px;font-weight:600}.a1 small{color:@@C}.a2{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.a2>div{background:@@I;padding:14px 18px}.a2 small{color:@@B}.a2 b{display:block;font-size:13px;font-weight:600;margin-bottom:4px}.a2 span{font-size:9px;color:#4A5570}.a3{border:1px dashed #8A94A8;padding:12px 22px;font-size:9px;color:#4A5570}.a3 small{color:#8A94A8}
.fl{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-top:30px}.fl>div{padding:0 22px 0 0;border-top:3px solid @@B;padding-top:16px;margin-right:18px}.fl i{font-style:normal;color:@@B;font-size:8px;font-weight:700}.fl h4{font-size:14px;margin:6px 0}
.faq{margin-top:20px;border-top:1px solid #8A94A8}.faq>div{padding:11px 0;border-bottom:1px solid #E1E5EC}.faq h4{font-size:11px;font-weight:600;margin-bottom:3px}
.acc{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 30px;margin-top:24px}.acc>div{border-top:1px solid #8A94A8;padding-top:14px}.acc i{font-style:normal;color:@@B;font-size:8px;font-weight:700}.acc h4{font-size:13px;margin:6px 0}
.endp header{display:none}.endp{background:@@N;display:flex;align-items:center;justify-content:center}.end{text-align:center}.end p{color:#9FB2D6!important;margin-top:22px;font-size:10px;letter-spacing:.1em}
'''
for k,v in dict(N=NAVY,B=BLUE,C=CYAN,I=ICE).items(): css=css.replace('@@'+k,v)

# ===== DOCUMENTO ÚNICO =====
import re as _r
start('all','Identidade visual')
cover('Identidade visual','Manual da marca: plataforma, voz, logotipo, cor e aplicações')
toc([('01','Plataforma da marca','Propósito, público, valores e arquitetura da mensagem',''),('02','Voz e mensagens','Tom de voz, vocabulário, canais e exemplos',''),('03','Logotipo','Anatomia, proteção, tamanhos, variações, tema claro e escuro e usos incorretos',''),('04','Cor','Paleta, papéis, status, impressão e contraste',''),('05','Tipografia','Família tipográfica e hierarquia',''),('06','Elementos gráficos','Símbolo, filete, cantos e ícones',''),('07','Imagem e movimento','Fotografia e princípios de animação',''),('08','Layout e tokens','Grade, espaçamento e design tokens',''),('09','Aplicações','Papelaria, apresentações, vestuário, brindes, redes sociais, LinkedIn e site',''),('10','Acessibilidade e inclusão','Cor, texto, imagem e movimento para todos',''),('11','Governança','Aprovação, fluxo, perguntas frequentes e arquivos','')])
close()
head2=DOCS['all'][:2];tail2=DOCS['all'][2:]
content=DOCS['iv'][2:-1]+DOCS['mm'][2:-1]
NUM={'Plataforma da marca':1,'Voz e mensagens':2,'Logotipo':3,'Cor':4,'Tipografia':5,'Elementos gráficos':6,'Imagem e movimento':7,'Layout e tokens':8,'Aplicações':9,'Acessibilidade e inclusão':10,'Governança':11}
DROP={'Tamanho mínimo','Site: estrutura das seções'}
REN={'Versões':'Variações do logotipo','Mensagens: evite e prefira':'Assinatura e exemplos de frases'}
ORD=['Fornecimento de produtos e soluções tecnológicas B2B','Público e proposta de valor','Arquitetura da mensagem','Valores e personalidade','Tom de voz','Vocabulário','Tom por canal','Assinatura e exemplos de frases','Versão principal','Anatomia','Área de proteção','Tamanho mínimo e logotipo responsivo','Variações do logotipo','Tema claro e escuro','Usos incorretos','Paleta','Papéis das cores','Cores de status','Valores para impressão','Combinações e contraste','Inter','Elementos de apoio','Fotografia','Movimento','Grade e espaçamento','Design tokens','Papelaria','Apresentações e documentos','Vestuário e uniformes','Brindes e materiais','Redes sociais','LinkedIn','Ambiente digital','Marca para todos','Checklist antes de publicar','Fluxo de aprovação','Perguntas frequentes','Arquivos e versões']
out=[]
for p in content:
    t=_r.search(r'<h2>(.*?)</h2>',p).group(1)
    if t in DROP: continue
    if t in REN: p=p.replace('<h2>'+t+'</h2>','<h2>'+REN[t]+'</h2>');t=REN[t]
    e=_r.search(r'<div class="eye">(\d\d) · (.*?)</div>',p)
    if e:
        n=NUM[e.group(2)]
        p=p.replace(e.group(0),f'<div class="eye">{n:02d} · {e.group(2)}</div>')
        p=_r.sub(r'(<header><b>FORNETECH</b><span>)\d\d ',lambda m:m.group(1)+f'{n:02d} ',p)
    else: n=0
    out.append((n,ORD.index(t) if t in ORD else 0,p))
out.sort(key=lambda x:(x[0],x[1]))
DOCS={'all':head2+[x[2] for x in out]+tail2}
import os,re
for k in DOCS:
    pgs=[p.replace('Manual da marca · Versão','Identidade visual · Versão') for p in DOCS[k]];first={}
    for i,p in enumerate(pgs,1):
        m=re.search(r'<div class="eye">(\d\d) ·',p)
        if m and m.group(1) not in first: first[m.group(1)]=i
    DOCS[k]=[re.sub(r'<span>\d\d</span></footer>',lambda m,i=i:f'<span>{i:02d}</span></footer>',p) for i,p in enumerate(pgs,1)]
    pgs=DOCS[k]
    DOCS[k]=[re.sub(r'@PG(\d\d)@',lambda m:f'{first.get(m.group(1),0):02d}',p) for p in pgs]
for k,(fn,t) in {'all':('identidade-visual','Identidade visual')}.items():
    h=f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>FORNETECH · {t}</title><style>{css}</style></head><body>{"".join(DOCS[k])}</body></html>'
    open(fn+'.html','w').write(h);print(fn,len(DOCS[k]),'páginas')
