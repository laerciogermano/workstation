# Gera variacoes-e-usos.html (960x540 por página). PDF: Chrome headless.
NAVY,BLUE,CYAN,DEEP,ICE='#061831','#0057F2','#10AEFB','#001957','#EAF2FF'
pages=[]
def I(n,st=''): return f'<img src="assets/{n}.png" style="{st}" alt="">'
def pg(sec,body,n=[0]):
    n[0]+=1
    pages.append(f'<section class="pg"><header><b>FORNETECH</b><span>{sec}</span></header>{body}<footer><span>Variações de logo e usos · Versão 1.1</span><span>{n[0]+1:02d}</span></footer></section>')
def T(e,t,l=''): return f'<div class="eye">{e}</div><h2>{t}</h2>'+(f'<p class="lead">{l}</p>' if l else '')
def cell(bg,img,cap,h=150,w=170,ol=False):
    return f'<figure><div class="v" style="background:{bg};height:{h}px;{"outline:1px solid #DCE1EA;outline-offset:-1px;" if ol else ""}">{I(img,f"width:{w}px;max-height:{h-40}px;object-fit:contain")}</div><figcaption>{cap}</figcaption></figure>'

pages.append(f'''<section class="pg cover"><div class="cl">{I("horizontal-color","width:430px")}</div>
<div class="cb"><div><h1>Variações de logo e usos</h1><p>Complemento da identidade visual · versões, ícones e aplicações</p></div><div class="meta"><span>Versão 1.1</span><span>Dezembro de 2026</span></div></div></section>''')

pg('01 Variações',T('01 · Variações','Lockups','Quatro arranjos do mesmo logotipo. Use o horizontal sempre que couber; o vertical quando o espaço for mais alto que largo.')+
 '<div class="g4">'+cell('#fff','horizontal-color','Horizontal · principal',150,150,True)+cell('#fff','vertical-color','Vertical · empilhado',150,120,True)+cell('#fff','nome-color','Só o nome · wordmark',150,150,True)+cell('#fff','simbolo-color','Só o símbolo',150,80,True)+'</div>'
 +'<div class="caps"><div><b>Horizontal</b>Papelaria, site, assinatura, apresentações</div><div><b>Vertical</b>Embalagem, selos, banners altos, totens</div><div><b>Só o nome</b>Rodapés, faixas longas, onde o símbolo já aparece</div><div><b>Só o símbolo</b>Ícones, avatares, favicon, costura</div></div>')

pg('01 Variações',T('01 · Variações','Horizontal em cada fundo','Dez versões do logotipo horizontal. A nova negativa colorida mantém TECH em ciano sobre navy, como no wordmark colorido.')+
 '<div class="g5">'+cell('#fff','horizontal-color','Positiva',100,120,True)+cell(NAVY,'horizontal-negativo','Negativa colorida · nova',100,120)+cell(NAVY,'horizontal-branco','Negativa branca',100,120)+cell(BLUE,'horizontal-branco','Branca sobre azul',100,120)+cell(ICE,'horizontal-navy','Navy sobre azul-gelo',100,120)+'</div>'
 +'<div class="g5" style="margin-top:12px">'+cell('#fff','horizontal-navy','Mono navy',100,120,True)+cell('#fff','horizontal-azul','Mono azul',100,120,True)+cell(DEEP,'horizontal-negativo','Negativa sobre azul profundo',100,120)+cell('#E5E8EE','horizontal-navy','Navy sobre cinza',100,120)+cell('#fff','horizontal-color','Tamanho mínimo · 140 px',100,70,True)+'</div>'
 +'<p class="cap">A negativa colorida só vai sobre navy ou azul profundo. Sobre azul FORNE e fotos escuras, use a branca.</p>')

pg('01 Variações',T('01 · Variações','Vertical em cada fundo','Símbolo sobre o nome, centralizados. Mesma proporção entre as partes em todas as versões.')+
 '<div class="g5">'+cell('#fff','vertical-color','Positiva',200,110,True)+cell(NAVY,'vertical-negativo','Negativa colorida',200,110)+cell(NAVY,'vertical-branco','Negativa branca',200,110)+cell(BLUE,'vertical-branco','Branca sobre azul',200,110)+cell(ICE,'vertical-navy','Navy sobre azul-gelo',200,110)+'</div>')

pg('01 Variações',T('01 · Variações','Ícones e avatares','O símbolo centralizado em quadrado de cantos arredondados (app, favicon) ou em círculo (redes sociais, WhatsApp). Margem de 27% a 30% de cada lado.')+
 '<div class="g4s">'+''.join(f'<figure><div class="v" style="height:88px;background:#F2F4F8">{I("icone-app-"+k,"width:64px")}</div><figcaption>App · {n}</figcaption></figure>' for k,n in [('navy','navy'),('azul','azul'),('branco','branco'),('gelo','azul-gelo')])+'</div>'
 +'<div class="g4s" style="margin-top:10px">'+''.join(f'<figure><div class="v" style="height:88px;background:#F2F4F8">{I("avatar-redondo-"+k,"width:64px")}</div><figcaption>Avatar · {n}</figcaption></figure>' for k,n in [('navy','navy'),('azul','azul'),('branco','branco'),('gelo','azul-gelo')])+'</div>'
 +f'<div class="fav"><b>Favicon</b>{I("favicon-16","width:16px")}{I("favicon-32","width:32px")}{I("favicon-48","width:48px")}{I("favicon-180","width:56px")}<span>16 · 32 · 48 · 180 px</span></div>')

pg('02 Usos',T('02 · Usos','Assinatura de e-mail e papel timbrado')+f'''<div class="tbl" style="gap:30px;align-items:flex-start">
<div class="art mail"><div class="mh2"><i></i><i></i><i></i><span>Nova mensagem</span></div><div class="mb2"><p>Olá, Marina,</p><p>Segue a proposta de reposição mensal. Qualquer ajuste, é só responder.</p>
<div class="sigm">{I("horizontal-color","width:104px")}<hr><b>Nome Sobrenome</b><span>Cargo</span><span>(00) 0000-0000 · nome@fornetech.com.br</span><span class="lk">fornetech.com.br</span></div></div></div>
<div class="art a4"><div class="top">{I("horizontal-color","width:96px")}</div><div class="lines"><i style="width:60%"></i><i></i><i></i><i style="width:80%"></i><i></i><i style="width:50%"></i></div><div class="bt"><span>Razão social, CNPJ e endereço a definir</span><span>fornetech.com.br</span></div><u></u></div></div>
<div class="caps"><div><b>Assinatura</b>Logotipo horizontal a 104 px, sem imagem de fundo, sem animação</div><div><b>Papel timbrado</b>A4 · logotipo no topo à esquerda, filete azul no rodapé</div></div>''')

pg('02 Usos',T('02 · Usos','Embalagem e fita adesiva')+f'''<div class="tbl" style="gap:40px">
<div class="box"><div class="bx"><div class="lg">{I("vertical-navy","width:92px")}</div><span class="lbl">Suprimentos e tecnologia para empresas</span></div></div>
<div class="box"><div class="bx" style="background:#fff;outline:1px solid #DCE1EA"><div class="lg">{I("vertical-color","width:92px")}</div><span class="lbl">Frágil · equipamento de tecnologia</span></div></div>
<div class="rl"><div class="roll" style="background:{BLUE}"><b>{I("horizontal-branco","width:120px")}{I("horizontal-branco","width:120px")}{I("horizontal-branco","width:120px")}</b></div><div class="roll" style="background:{NAVY};margin-top:10px"><b>{I("horizontal-negativo","width:120px")}{I("horizontal-negativo","width:120px")}{I("horizontal-negativo","width:120px")}</b></div></div></div>
<div class="caps"><div><b>Caixa kraft</b>Uma cor: navy sobre o papel, vertical centralizado na tampa</div><div><b>Caixa branca</b>Logotipo vertical em cores</div><div><b>Fita adesiva</b>Horizontal repetido: branco sobre azul, ou negativo sobre navy</div></div>''')

pg('02 Usos',T('02 · Usos','Veículo de entrega e fachada')+f'''<div class="tbl" style="gap:26px;padding:26px">
<div class="van"><div class="vb"><div class="cab"></div>{I("horizontal-branco","position:absolute;left:34px;top:46px;width:170px;z-index:2")}<span class="vt">fornetech.com.br</span></div><i class="w1"></i><i class="w2"></i></div>
<div class="fach"><div class="sign">{I("horizontal-negativo","width:190px")}</div><div class="shop"><i></i><i></i></div></div></div>
<div class="caps"><div><b>Van</b>Carroceria branca, logotipo branco sobre faixa azul FORNE, endereço eletrônico na lateral</div><div><b>Fachada</b>Letreiro navy com a negativa colorida; margem livre igual à altura do F</div></div>''')

pg('02 Usos',T('02 · Usos','Crachá, colete e caneta')+f'''<div class="tbl" style="gap:36px">
<div class="badge"><div class="hole"></div><div class="bh">{I("horizontal-branco","width:100px")}</div><div class="ph4"></div><b>Nome Sobrenome</b><span>Cargo</span><div class="bar3"></div></div>
<div class="vest"><svg viewBox="0 0 120 150"><path d="M30 8 L48 8 L60 30 L72 8 L90 8 L112 38 L100 146 L20 146 L8 38 Z" fill="{BLUE}"/><path d="M60 30 L60 146" stroke="#fff" stroke-width="2" opacity=".4"/></svg>{I("simbolo-branco","position:absolute;left:84px;top:62px;width:26px")}<span>fornetech.com.br</span></div>
<div class="pen"><div class="pb" style="background:{NAVY}">{I("nome-branco")}</div><div class="pb" style="background:{BLUE};margin-top:14px">{I("nome-branco")}</div><div class="pb" style="background:#fff;outline:1px solid #DCE1EA;margin-top:14px">{I("nome-color")}</div></div></div>
<div class="caps"><div><b>Crachá</b>Cabeçalho navy, logotipo branco; nome e cargo em Inter</div><div><b>Colete / camisa</b>Símbolo branco no peito, bordado ou serigrafia em uma cor</div><div><b>Caneta</b>Só o nome, ao longo do corpo, em branco ou colorido</div></div>''')

pg('02 Usos',T('02 · Usos','Aba do navegador, WhatsApp e redes')+f'''<div class="tbl" style="gap:26px;align-items:flex-start">
<div class="brw"><div class="tabs"><div class="tab">{I("favicon-32","width:12px")}<span>Fornetech</span></div><div class="tab o"><span>Nova guia</span></div></div><div class="url">fornetech.com.br</div><div class="bd">{I("horizontal-color","width:130px")}</div></div>
<div class="wa"><div class="wh">{I("avatar-redondo-navy","width:26px")}<div><b>Fornetech</b><small>Conta comercial</small></div></div><div class="bub">Olá! Sua cotação está pronta.</div><div class="bub me">Pode enviar.</div></div>
<div class="sn"><div class="sa">{I("avatar-redondo-navy","width:50px")}{I("avatar-redondo-azul","width:50px")}</div><small>Avatar de perfil · redes sociais</small><div class="sb" style="margin-top:12px">{I("horizontal-negativo","width:120px")}</div><small>Capa / banner · negativa colorida</small></div></div>
<div class="caps"><div><b>Favicon</b>Ícone navy, 32 px; 180 px para tela inicial</div><div><b>WhatsApp Business</b>Avatar redondo navy, símbolo com 27% de margem</div><div><b>Perfil e capa</b>Avatar redondo; capa em navy com a negativa colorida</div></div>''')

bad=[('horizontal-negativo','#1E4FB8','','Negativa colorida só sobre navy'),('vertical-color','#1E4FB8','','Cor sobre azul: use a branca'),('simbolo-color','#10AEFB','','Símbolo colorido não vai sobre ciano'),('nome-color','#fff','transform:scaleY(1.5);','Não esticar o nome'),('icone-app-navy','#fff','border-radius:50%;','Não recortar o ícone em outra forma'),('vertical-color','#fff','transform:rotate(90deg);','Não girar o vertical')]
cs=''.join(f'<figure><div class="v" style="background:{bg};height:110px;outline:1px solid #DCE1EA;outline-offset:-1px">{I(n,"width:100px;max-height:70px;object-fit:contain;"+st)}</div><figcaption><s></s>{t}</figcaption></figure>' for n,bg,st,t in bad)
pg('03 Cuidados',T('03 · Cuidados','Usos incorretos das novas versões','Valem também as regras do manual: não distorcer, não girar, não alterar cores, não aplicar sombra.')+f'<div class="g3">{cs}</div>')

css='''
@font-face{font-family:Inter;font-weight:100 900;src:url(../identidade-visual/assets/fonts/inter-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+1E00-1EFF}
@font-face{font-family:Inter;font-weight:100 900;src:url(../identidade-visual/assets/fonts/inter-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2122,U+2212}
@page{size:960px 540px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,"Segoe UI","Helvetica Neue",Arial,sans-serif;color:@N;background:#D9DDE4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:960px;height:540px;background:#fff;position:relative;overflow:hidden;margin:0 auto 24px;padding:0 54px;break-after:page}
@media print{body{background:#fff}.pg{margin:0}}
header{display:flex;justify-content:space-between;padding:26px 0 10px;border-bottom:1px solid #D5DAE3;font-size:8px;letter-spacing:.16em;text-transform:uppercase}
header b{font-weight:800}header span{color:#8A94A8}
footer{position:absolute;left:54px;right:54px;bottom:22px;display:flex;justify-content:space-between;font-size:8px;color:#8A94A8}
.eye{margin-top:30px;font-size:8px;letter-spacing:.16em;text-transform:uppercase;color:@B;font-weight:600}
h2{font-size:25px;font-weight:600;letter-spacing:-.01em;margin-top:8px}
.lead{font-size:11px;line-height:1.65;color:#4A5570;max-width:640px;margin-top:10px}
.cap{font-size:9px;color:#6B7690;margin-top:14px;max-width:700px;line-height:1.6}
.cover{padding:0 70px}.cl{position:absolute;left:70px;top:130px}
.cb{position:absolute;left:70px;right:70px;bottom:60px;border-top:1px solid #8A94A8;padding-top:22px;display:flex;justify-content:space-between;align-items:flex-end}
.cb h1{font-size:24px;font-weight:600}.cb p{font-size:10px;color:#6B7690;margin-top:6px}.meta{font-size:9px;color:#6B7690;display:flex;gap:28px}
.g4,.g4s{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:20px}.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-top:20px}.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:20px}
.g4s{margin-top:14px}.v{display:flex;align-items:center;justify-content:center}
figcaption{font-size:8px;letter-spacing:.08em;text-transform:uppercase;color:#6B7690;margin-top:7px;display:flex;align-items:center;gap:6px}figcaption s{width:8px;height:2px;background:#D6203A;flex:none}
.caps{display:flex;gap:22px;margin-top:14px;font-size:8px;color:#6B7690}.caps div{flex:1;line-height:1.5}.caps b{display:block;color:@N;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
.fav{display:flex;align-items:center;gap:14px;margin-top:12px;font-size:8px;color:#6B7690}.fav b{text-transform:uppercase;letter-spacing:.1em;color:@N;font-weight:600}
.tbl{display:flex;gap:26px;margin-top:20px;background:#F2F4F8;padding:30px;align-items:center;justify-content:center;min-height:250px}.art{position:relative;overflow:hidden}
.mail{width:380px;background:#fff;box-shadow:0 0 0 1px #D5DAE3}.mh2{background:#EEF1F6;height:22px;display:flex;align-items:center;gap:5px;padding:0 10px;font-size:7px;color:#6B7690}.mh2 i{width:6px;height:6px;border-radius:50%;background:#C9CED8}.mh2 span{margin-left:10px}
.mb2{padding:14px 18px}.mb2>p{font-size:8px;line-height:1.5;margin-bottom:6px}.sigm{margin-top:12px;font-size:7px;color:#4A5570;line-height:1.6}.sigm hr{border:0;border-top:2px solid @B;width:28px;margin:7px 0}.sigm b{display:block;font-size:9px;color:@N}.sigm span{display:block}.lk{color:@B}
.a4{width:176px;height:249px;background:#fff;box-shadow:0 0 0 1px #D5DAE3;padding:20px}.a4 .lines{margin-top:40px}.a4 .lines i{display:block;height:4px;background:#E1E5EC;margin-bottom:9px}.a4 .bt{position:absolute;left:20px;right:20px;bottom:14px;font-size:5px;color:#8A94A8;display:flex;justify-content:space-between}.a4 u{position:absolute;left:0;right:0;bottom:0;height:5px;background:@B}
.box{display:flex;flex-direction:column;align-items:center}.bx{position:relative;width:180px;height:170px;background:#C9A777;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;box-shadow:inset 0 -14px 0 rgba(0,0,0,.08)}.bx .lbl{font-size:6px;font-weight:600;color:@N;text-align:center;letter-spacing:.04em}
.rl{display:flex;flex-direction:column}.roll{width:150px;height:46px;overflow:hidden;position:relative}.roll b{position:absolute;left:14px;top:0;bottom:0;display:flex;align-items:center;gap:26px}
.van{position:relative;width:340px;height:190px}.vb{position:absolute;inset:0 0 22px 0;background:#fff;box-shadow:0 0 0 1px #CBD2DE;border-radius:12px 40px 8px 8px;overflow:hidden}.vb:before{content:'';position:absolute;left:0;right:0;top:30px;height:90px;background:@B}.cab{position:absolute;right:0;top:0;width:90px;height:90px;background:#DDE6F5}.vt{position:absolute;left:34px;bottom:14px;font-size:8px;font-weight:600;color:@N}.van i{position:absolute;bottom:0;width:40px;height:40px;border-radius:50%;background:@N;border:6px solid #8A94A8}.w1{left:50px}.w2{right:60px}
.fach{width:260px}.sign{height:70px;background:@N;display:flex;align-items:center;justify-content:center}.shop{height:130px;background:#fff;box-shadow:0 0 0 1px #CBD2DE;display:flex;gap:12px;padding:20px;justify-content:center}.shop i{flex:1;background:#DDE6F5}
.badge{position:relative;width:140px;height:220px;background:#fff;box-shadow:0 0 0 1px #D5DAE3;text-align:center;padding-bottom:12px;border-radius:8px;overflow:hidden}.hole{position:absolute;top:6px;left:50%;width:30px;height:6px;border-radius:4px;background:#CBD2DE;transform:translateX(-50%);z-index:2}.bh{height:60px;background:@N;display:flex;align-items:center;justify-content:center;padding-top:6px}.ph4{width:62px;height:62px;border-radius:50%;background:#DDE6F5;margin:14px auto 8px;border:3px solid #fff;outline:1px solid #CBD2DE}.badge b{display:block;font-size:10px}.badge span{font-size:7px;color:#6B7690}.bar3{position:absolute;left:0;right:0;bottom:0;height:8px;background:@B}
.vest{position:relative;width:160px;height:200px}.vest svg{width:100%;height:100%}.vest span{position:absolute;left:0;right:0;bottom:30px;text-align:center;font-size:6px;color:#fff;font-weight:600}
.pen{display:flex;flex-direction:column}.pb{width:200px;height:16px;border-radius:8px;display:flex;align-items:center;justify-content:center;transform:rotate(-8deg)}.pb img{height:7px;width:auto}
.brw{width:280px;background:#fff;box-shadow:0 0 0 1px #D5DAE3}.tabs{display:flex;background:#DDE1E8;padding:8px 8px 0;gap:4px}.tab{display:flex;gap:6px;align-items:center;background:#fff;padding:6px 10px;border-radius:6px 6px 0 0;font-size:7px;max-width:140px}.tab.o{background:transparent;color:#6B7690}.url{padding:6px 12px;font-size:7px;color:#4A5570;border-bottom:1px solid #E1E5EC}.bd{height:120px;display:flex;align-items:center;justify-content:center}
.wa{width:190px;background:#E8EEF7;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px #D5DAE3;padding-bottom:6px}.wh{display:flex;gap:8px;align-items:center;background:@N;color:#fff;padding:8px 10px}.wh b{display:block;font-size:8px}.wh small{font-size:6px;color:#9FB2D6}.bub{margin:10px;background:#fff;font-size:7px;padding:7px 9px;border-radius:0 8px 8px 8px;width:75%}.bub.me{margin-left:auto;background:#D6E6FF;border-radius:8px 0 8px 8px;width:40%}
.sn{width:170px}.sa{display:flex;gap:10px}.sn small{display:block;font-size:7px;color:#6B7690;margin-top:6px}.sb{height:56px;background:@N;display:flex;align-items:center;justify-content:center}
'''
html='<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Fornetech · Variações de logo e usos</title><style>'+css.replace('@N',NAVY).replace('@B',BLUE)+'</style></head><body>'+''.join(pages)+'</body></html>'
open('variacoes-e-usos.html','w').write(html)
