IC=['<svg viewBox="0 0 48 48"><path d="M24 5 41 14v20L24 43 7 34V14zM7 14l17 9 17-9M24 23v20"/></svg>','<svg viewBox="0 0 48 48"><path d="M14 36a9 9 0 0 1-1-18 12 12 0 0 1 23 3 7.5 7.5 0 0 1-1 15z"/></svg>','<svg viewBox="0 0 48 48"><path d="M10 28v-6a14 14 0 0 1 28 0v6M8 24h5v10H8zM35 24h5v10h-5zM38 34c0 5-5 7-12 7"/></svg>','<svg viewBox="0 0 48 48"><path d="M4 22l9-8 7 3 6-3 9 8-14 15zM13 14l-5 8M35 14l5 8"/></svg>','<svg viewBox="0 0 48 48"><path d="M7 41h34M10 41V30h6v11M21 41V22h6v19M32 41V14h6v27M10 22l10-8 8 5 11-11"/></svg>']
def wv2(op=1):
    return f'''<svg class="wvs" viewBox="0 0 400 560" preserveAspectRatio="xMaxYMax slice" style="opacity:{op}"><defs><linearGradient id="a" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#007BFF" stop-opacity="0"/><stop offset="1" stop-color="#00C2FF" stop-opacity=".5"/></linearGradient></defs>
<path d="M400 0 C340 130 300 300 210 560 L400 560Z" fill="url(#a)" opacity=".5"/><path d="M400 70 C370 190 350 330 300 560 L400 560Z" fill="url(#a)" opacity=".9"/><path d="M400 0 C330 140 285 310 190 560" fill="none" stroke="#00C2FF" stroke-opacity=".55" stroke-width="1"/></svg>'''
def mark(w,right=-12,bottom=-6,op=.14): return f'<img src="assets/simbolo-tom-t.png" class="wm" style="width:{w}px;right:{right}px;bottom:{bottom}px;opacity:{op}">'
def cap2(a,b): return f'<figcaption><b>{a}</b>{b}</figcaption>'

# ---------- IMPRESSOS
imp=f'''<div class="tbl">
<figure><div class="art navy" style="width:243px;height:344px">{wv2()}{mark(300,-60,-30,.10)}<img src="assets/logo-neg-sd-t.png" class="lg2" style="width:104px"><div class="tx"><i class="rl"></i><small>Soluções corporativas</small><h3>Tecnologia que impulsiona <em>negócios.</em></h3></div></div></figure>
<figure><div class="art white" style="width:243px;height:344px"><img src="assets/logo-sd-t.png" style="width:92px;position:absolute;left:20px;top:20px"><h4>Do equipamento ao serviço, uma só parceira.</h4>
<ol class="sv"><li><b>01</b>Produtos tecnológicos</li><li><b>02</b>Soluções em nuvem</li><li><b>03</b>Serviços especializados</li><li><b>04</b>Parceria estratégica</li></ol><div class="ct2"><small>Fale com um especialista</small><b>techsail.com.br</b></div></div></figure>
<figure><div class="art white" style="width:243px;height:344px"><img src="assets/logo-sd-t.png" style="width:88px;position:absolute;left:24px;top:24px"><div class="adr">Av. Exemplo, 1000<br>São Paulo · SP<br>techsail.com.br</div><div class="body"><i style="width:34%"></i><span></span><span></span><span class="s"></span><span></span><span></span><span></span><span class="m"></span><span></span><span class="s"></span></div><div class="fo"><img src="assets/simbolo-flat-t.png" style="width:14px"><small>Fornecimento de produtos e serviços tecnológicos B2B</small></div></div></figure></div>
<div class="caps"><div><b>Panfleto A5 · frente</b>148 × 210 mm · 4/0 cores · papel couché 150 g</div><div><b>Panfleto A5 · verso</b>148 × 210 mm · 4/4 cores</div><div><b>Papel timbrado A4</b>210 × 297 mm · logotipo a 25 mm do topo e da lateral</div></div>'''

# ---------- INSTAGRAM
def pst(cls,inner): return f'<div class="art {cls} sq">{inner}</div>'
s1=pst("navy",wv2()+mark(230,-50,-40,.10)+'<img src="assets/logo-neg-sd-t.png" class="lg2" style="width:88px"><div class="tx"><i class="rl"></i><h3>Tecnologia que impulsiona <em>negócios.</em></h3></div>')
s2=pst("gray",'<div class="tx dk"><small>Soluções em nuvem</small><h3>Infraestrutura que acompanha o crescimento.</h3></div><img src="assets/simbolo-flat-t.png" style="position:absolute;left:20px;top:20px;width:30px"><i class="rl bl" style="position:absolute;left:20px;bottom:0;margin:0;height:5px"></i>')
s3=pst("blue",'<img src="assets/logo-branco-sd-t.png" class="lg2" style="width:88px"><div class="tx"><h3>Navegando por soluções, conectando negócios.</h3></div>')
st=f'<div class="art navy" style="width:176px;height:312px">{wv2()}{mark(260,-70,-30,.10)}<img src="assets/logo-neg-sd-t.png" class="lg2" style="width:92px"><div class="tx" style="bottom:56px"><i class="rl"></i><small>Soluções corporativas</small><h3>Tecnologia que impulsiona <em>negócios.</em></h3></div><div class="cta2">Saiba mais</div></div>'
soc=f'''<div class="tbl" style="gap:22px;align-items:flex-end"><figure style="width:268px">{s1}</figure><figure style="width:268px">{s2}</figure><figure style="width:268px">{s3}</figure><figure>{st}</figure></div>
<div class="caps c4"><div><b>Feed · variação 1</b>1080 × 1080 px · fundo marinho</div><div><b>Feed · variação 2</b>1080 × 1080 px · fundo cinza</div><div><b>Feed · variação 3</b>1080 × 1080 px · fundo azul tech</div><div><b>Stories</b>1080 × 1920 px · área segura de 250 px</div></div>'''

# ---------- LINKEDIN
ban=f'<div class="art navy" style="width:720px;height:180px">{wv2()}{mark(250,-30,-70,.10)}<img src="assets/logo-neg-sd-t.png" style="position:absolute;left:34px;top:22px;width:190px"><div class="tx" style="left:34px;bottom:68px"><h3 style="font-size:20px">Tecnologia que impulsiona <em>negócios.</em></h3></div></div>'
prof=f'<div class="prof"><img src="assets/app-icon-flat.png" class="av2"><div><b>TECHSAIL</b><span>Fornecimento de produtos e serviços tecnológicos B2B</span></div></div>'
post=f'<div class="art navy" style="width:360px;height:188px">{wv2()}{mark(170,-20,-40,.10)}<img src="assets/logo-neg-sd-t.png" class="lg2" style="width:84px"><div class="tx" style="bottom:18px"><small>Guia</small><h3 style="font-size:17px">Nuvem para empresas em crescimento</h3></div></div>'
ln=f'''<div class="tbl" style="align-items:flex-start;gap:30px;padding:30px"><figure><div class="liw">{ban}{prof}</div></figure><figure style="width:360px"><div class="lip"><div class="ph"><img src="assets/app-icon-flat.png"><div><b>TECHSAIL</b><span>Patrocinado</span></div></div><p>Como a infraestrutura em nuvem reduz custos e aumenta a previsibilidade da operação.</p>{post}</div></figure></div>
<div class="caps" style="grid-template-columns:720px 1fr;gap:30px;padding:0 30px"><div><b>Capa da página</b>1128 × 191 px · símbolo e texto dentro da área central</div><div><b>Publicação</b>1200 × 627 px</div></div>'''

# ---------- VESTUARIO
NECK_F="M135 38 C150 94 250 94 265 38"
BODY="M135 38 L60 66 C48 70 40 80 36 92 L8 168 L66 192 L84 150 L84 392 Q84 402 94 402 L306 402 Q316 402 316 392 L316 150 L334 192 L392 168 L364 92 C360 80 352 70 340 66 L265 38 C250 94 150 94 135 38Z"
def tee(fill,dark,seam,back=False,uid="t",art=""):
    nk="M135 38 C150 54 250 54 265 38 C250 94 150 94 135 38Z" if not back else ""
    neck=f'<path d="{nk}" fill="{dark}"/><path d="{NECK_F}" fill="none" stroke="{seam}" stroke-width="9" stroke-linecap="round"/>' if not back else f'<path d="M135 38 C150 58 250 58 265 38" fill="none" stroke="{seam}" stroke-width="9" stroke-linecap="round"/>'
    return f'''<svg viewBox="0 0 400 420" class="tsv"><defs><linearGradient id="{uid}s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".18" stop-color="#000" stop-opacity="0"/><stop offset=".82" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient><linearGradient id="{uid}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient><filter id="{uid}f" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#0B1F44" flood-opacity=".28"/></filter></defs>
<g filter="url(#{uid}f)"><path d="{BODY}" fill="{fill}"/></g><path d="{BODY}" fill="url(#{uid}s)"/><path d="{BODY}" fill="url(#{uid}v)"/>

<path d="M92 392 L308 392" stroke="{seam}" stroke-opacity=".55" stroke-width="1.4"/>{neck}{art}</svg>'''
NV,NVd,NVs="#0B1F44","#07142E","#13306A"
WH,WHd,WHs="#F3F4F6","#D9DDE4","#E4E7EC"
front=tee(NV,NVd,NVs,uid="a",art='<image href="assets/simbolo-neg-flat-t.png" x="232" y="108" width="46" height="38"/>')
back=tee(NV,NVd,NVs,back=True,uid="b",art='<image href="assets/logo-neg-flat-t.png" x="112" y="104" width="176" height="46"/>')
white=tee(WH,WHd,WHs,uid="c",art='<image href="assets/simbolo-flat-t.png" x="232" y="108" width="46" height="38"/>')
ves=f'''<div class="tbl" style="gap:20px;padding:24px 30px"><figure>{front}</figure><figure>{back}</figure><figure>{white}</figure></div>
<div class="caps c3"><div><b>Camiseta marinho · frente</b>Símbolo no peito esquerdo · 45 mm de largura</div><div><b>Camiseta marinho · costas</b>Logotipo centralizado · 180 mm de largura</div><div><b>Camiseta branca · frente</b>Símbolo no peito esquerdo · versão colorida</div></div>'''

# ---------- DIGITAL
land=f'''<div class="bw"><div class="bar2"><i></i><i></i><i></i><span>techsail.com.br</span></div><div class="lp"><div class="nv"><img src="assets/logo-sd-t.png" style="width:104px"><div class="mn"><span>Produtos</span><span>Soluções</span><span>Serviços</span><span>Parcerias</span></div><div class="nb">Fale conosco</div></div>
<div class="hero navy">{wv2()}{mark(250,-30,-70,.09)}<div class="ht"><small>Fornecimento de produtos e serviços tecnológicos B2B</small><h3>Tecnologia que impulsiona <em>negócios.</em></h3><p>Produtos, nuvem e serviços especializados para empresas que querem crescer com segurança.</p><div class="b2">Solicitar proposta</div></div></div>
<div class="pil"><div>{IC[0]}Produtos<br>Tecnológicos</div><div>{IC[1]}Soluções<br>em Nuvem</div><div>{IC[2]}Serviços<br>Especializados</div><div>{IC[3]}Parceria<br>Estratégica</div><div>{IC[4]}Crescimento<br>Sustentável</div></div></div></div>'''
mail=f'''<div class="mail"><div class="mh2"><img src="assets/logo-sd-t.png" style="width:92px"></div><div class="mhd navy">{wv2()}<h3>Proposta comercial</h3></div><div class="mb2"><p>Olá, segue a proposta com os produtos e serviços discutidos em nossa reunião.</p><div class="l1"></div><div class="l1 s"></div><div class="b2">Ver proposta</div></div><div class="mf"><img src="assets/simbolo-neg-flat-t.png" style="width:16px"><span>TECHSAIL</span></div></div>'''
dig=f'''<div class="tbl" style="align-items:flex-start;gap:30px;padding:16px 30px;height:auto"><figure>{land}</figure><figure style="width:250px">{mail}</figure></div>
<div class="caps" style="grid-template-columns:1fr 250px;gap:30px;padding:0 30px"><div><b>Landing page</b>1440 px · grade de 12 colunas</div><div><b>E-mail marketing</b>600 px de largura</div></div>'''

EXTRA_CSS2="""
.tbl{background:#F1F3F7;display:flex;justify-content:center;align-items:center;gap:30px;padding:28px;height:392px}.tbl figure{margin:0;display:flex}
.art{position:relative;overflow:hidden;box-shadow:0 1px 2px rgba(11,31,68,.18),0 14px 30px -10px rgba(11,31,68,.3)}.art.white{background:#fff}.art.gray{background:#E5E7EB}.art.blue{background:#007BFF}.art.sq{width:100%;aspect-ratio:1}
.wm{position:absolute;pointer-events:none}.lg2{position:absolute;left:20px;top:20px;z-index:2}
.tx{position:absolute;left:20px;right:20px;bottom:22px;z-index:2;color:#fff}.tx small{display:block;font-size:7.5px;letter-spacing:.16em;text-transform:uppercase;color:#9FB2D6;margin-bottom:8px;font-weight:600}.tx h3{font-size:20px;font-weight:600;line-height:1.18;letter-spacing:-.01em}.tx h3 em{font-style:normal;color:#00C2FF}.tx.dk{color:#0B1F44}.tx.dk small{color:#007BFF}
.rl{display:block;width:28px;height:3px;background:#00C2FF;margin-bottom:14px}.rl.bl{background:#007BFF}
.art h4{position:absolute;left:20px;right:20px;top:78px;font-size:16px;font-weight:600;line-height:1.22;color:#0B1F44}
.sv{list-style:none;position:absolute;left:20px;right:20px;top:150px}.sv li{display:flex;gap:12px;font-size:10.5px;font-weight:500;padding:9px 0;border-top:1px solid #E1E5EC;color:#0B1F44}.sv b{color:#007BFF;font-weight:600;font-size:9px;padding-top:1px}
.ct2{position:absolute;left:0;right:0;bottom:0;height:56px;background:#0B1F44;color:#fff;padding:12px 20px}.ct2 small{display:block;font-size:8px;color:#9FB2D6;margin-bottom:3px}.ct2 b{font-size:12px;font-weight:600}
.adr{position:absolute;right:24px;top:26px;font-size:6.5px;line-height:1.6;color:#6B7690;text-align:right}.body{position:absolute;left:24px;right:24px;top:104px}.body i{display:block;height:6px;background:#0B1F44;margin-bottom:16px}.body span{display:block;height:3.5px;background:#E1E5EC;margin-bottom:8px}.body span.s{width:62%}.body span.m{width:82%}.fo{position:absolute;left:24px;right:24px;bottom:18px;border-top:1px solid #E1E5EC;padding-top:8px;display:flex;gap:6px;align-items:center}.fo small{font-size:5.5px;letter-spacing:.06em;text-transform:uppercase;color:#6B7690}
.caps{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:12px;font-size:11px;color:#4A5570;line-height:1.5}.caps.c4{grid-template-columns:268px 268px 268px 1fr}.caps.c3{grid-template-columns:repeat(3,1fr);padding:0 30px}.caps b{display:block;color:#0B1F44;font-weight:600;margin-bottom:2px}
.cta2{position:absolute;left:20px;right:20px;bottom:18px;height:26px;background:#fff;color:#0B1F44;font-size:9px;font-weight:600;display:flex;align-items:center;justify-content:center;z-index:2}
.liw{background:#fff;width:720px;box-shadow:0 1px 2px rgba(11,31,68,.18),0 14px 30px -10px rgba(11,31,68,.3)}.liw .art{box-shadow:none}.prof{display:flex;gap:16px;align-items:center;padding:16px 26px 20px}.av2{width:78px;height:78px;margin-top:-50px;border:3px solid #fff;border-radius:6px;position:relative;z-index:3}.prof b{display:block;font-size:17px;font-weight:600}.prof span{font-size:11px;color:#6B7690}
.lip{background:#fff;width:360px;box-shadow:0 1px 2px rgba(11,31,68,.18),0 14px 30px -10px rgba(11,31,68,.3)}.lip .art{box-shadow:none}.lip .ph{display:flex;gap:10px;align-items:center;padding:12px 14px}.lip .ph img{width:36px;height:36px;border-radius:4px}.lip b{font-size:12.5px;font-weight:600;display:block}.lip .ph span{font-size:10px;color:#6B7690}.lip p{padding:0 14px 12px;font-size:11.5px;line-height:1.5;color:#33415C}
.tsv{width:300px;height:315px;display:block}
.bw{width:690px;background:#fff;box-shadow:0 1px 2px rgba(11,31,68,.18),0 14px 30px -10px rgba(11,31,68,.3)}.bar2{height:24px;background:#E9ECF2;display:flex;align-items:center;gap:6px;padding:0 12px}.bar2 i{width:7px;height:7px;border-radius:50%;background:#C3C9D4}.bar2 span{margin-left:18px;background:#fff;font-size:8px;color:#6B7690;padding:3px 90px 3px 10px;border-radius:9px}
.lp{height:362px}.nv{display:flex;align-items:center;padding:12px 24px}.mn{display:flex;gap:22px;margin-left:46px;font-size:9px;font-weight:500;color:#4A5570}.nb{margin-left:auto;font-size:9px;font-weight:600;border:1px solid #0B1F44;padding:6px 13px}
.hero{height:208px;box-shadow:none}.ht{position:absolute;left:24px;top:28px;color:#fff;z-index:2;max-width:340px}.ht small{display:block;font-size:7px;letter-spacing:.14em;text-transform:uppercase;color:#9FB2D6;margin-bottom:10px;font-weight:600}.ht h3{font-size:27px;font-weight:600;line-height:1.14;letter-spacing:-.01em}.ht em{font-style:normal;color:#00C2FF}.ht p{font-size:9.5px;line-height:1.55;color:#C9D8F2;margin-top:10px}.b2{display:inline-block;background:#007BFF;color:#fff;font-size:9px;font-weight:700;padding:9px 18px;margin-top:14px}
.pil{display:grid;grid-template-columns:repeat(5,1fr);padding:12px 24px;font-size:9.5px;font-weight:600;line-height:1.35}.pil div{border-left:1px solid #E1E5EC;padding-left:12px}.pil div:first-child{border:none;padding:0}.pil span{display:block;width:20px;height:20px;border:2px solid #0B1F44;border-radius:5px;margin-bottom:8px}
.mail{width:250px;background:#fff;box-shadow:0 1px 2px rgba(11,31,68,.18),0 14px 30px -10px rgba(11,31,68,.3)}.mh2{padding:14px 18px}.mhd{height:90px;box-shadow:none}.mhd h3{position:absolute;left:18px;bottom:14px;color:#fff;font-size:17px;font-weight:600;z-index:2}.mb2{padding:16px 18px 18px}.mb2 p{font-size:10px;line-height:1.55;margin-bottom:12px}.l1{height:4px;background:#E5E7EB;margin-bottom:8px}.l1.s{width:70%}.mf{background:#0B1F44;padding:12px 18px;display:flex;gap:8px;align-items:center;color:#9FB2D6;font-size:7px;letter-spacing:.14em}
"""

PAP=f'''<div class="tbl" style="gap:30px"><figure><div class="art navy" style="width:300px;height:194px">{mark(260,-50,-40,1)}<img src="assets/logo-neg-sd-t.png" class="lg2" style="width:130px"><div class="tx" style="bottom:20px"><small style="margin:0">techsail.com.br</small></div></div></figure><figure><div class="art white" style="width:300px;height:194px"><img src="assets/logo-sd-t.png" style="position:absolute;left:24px;top:22px;width:110px"><div class="ci"><b>Nome Sobrenome</b><span>Gerente de Contas</span><span>nome@techsail.com.br</span><span>+55 11 0000-0000</span></div></div></figure><figure><div class="fac"><div class="band"><img src="assets/logo-neg-sd-t.png" style="width:140px"></div><div class="win"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="gr"></div></div></figure></div>
<div class="caps"><div><b>Cartão de visita · frente</b>85 × 55 mm · cor chapada marinho</div><div><b>Cartão de visita · verso</b>85 × 55 mm · papel branco fosco</div><div><b>Fachada</b>Placa marinho com logotipo negativo</div></div>'''
INST=f'''<div class="ap3"><figure><div class="art navy" style="width:560px;height:340px">{mark(330,-70,-60,1)}<div class="tx" style="left:36px;bottom:auto;top:110px;display:flex;gap:20px"><i style="width:2px;background:#4A6290"></i><h3 style="font-size:30px;font-weight:500;max-width:300px">Navegando por soluções, conectando <em>negócios.</em></h3></div></div><figcaption>Peça institucional · assinatura de campanha</figcaption></figure><div class="rules"><h5>Regras</h5><ul><li>Texto sempre alinhado à esquerda.</li><li>Uma palavra de destaque por mensagem.</li><li>Filete vertical fino separa o título da composição.</li><li>Fundos chapados: sem degradês, sombras ou texturas.</li></ul></div></div>'''

EXTRA_CSS2+="""
.navy,.mhd,.hero,.art.navy,.cover .lcov{background:#0B1F44!important}.wvs{display:none!important}.wm{opacity:1!important}
.art,.bw,.mail,.liw,.lip,.ig,.story,.card{box-shadow:none!important}.art.white,.liw,.lip,.bw,.mail{outline:1px solid #DCE1EA}.art.gray{background:#E5E7EB}
.tbl{background:#F4F6F9}
.tsv path[fill^="url"]{display:none}.tsv g[filter]{filter:none!important}.tsv path{stroke-opacity:.7}
.ci{position:absolute;left:24px;bottom:22px;font-size:9px;line-height:1.7;color:#4A5570}.ci b{display:block;color:#0B1F44;font-size:12px;font-weight:600}.ci span{display:block}
.fac{width:360px;height:250px;background:#E5E7EB;position:relative}.plate{position:absolute;left:30px;top:34px;background:#0B1F44;padding:20px 22px}.win{position:absolute;left:30px;right:30px;bottom:26px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.win i{display:block;height:46px;background:#fff}
.v.d{background:#0B1F44!important}
.tbl figure:nth-child(3) .tsv g path{stroke:#C3CAD6;stroke-width:1.6}
"""

EXTRA_CSS2+="""
.xm{position:absolute;background:rgba(0,123,255,.10);border:1px solid #007BFF;display:flex;align-items:center;justify-content:center}.xm b{font-size:13px;font-weight:600;color:#007BFF}
.fac{width:340px;height:230px;background:#E5E7EB;position:relative;overflow:hidden}.fac .band{position:absolute;left:0;right:0;top:0;height:72px;background:#0B1F44;display:flex;align-items:center;padding-left:28px}.fac .win{position:absolute;left:28px;right:28px;top:92px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.fac .win i{height:50px;background:transparent;border:1.5px solid #AEB7C6}.fac .gr{position:absolute;left:0;right:0;bottom:0;height:16px;background:#CBD2DD}
.pil svg{width:22px;height:22px;fill:none;stroke:#0B1F44;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;margin-bottom:8px;display:block}
.caps,.caps.c3{padding:0!important;grid-template-columns:repeat(3,1fr)!important}.caps.c4{grid-template-columns:repeat(4,1fr)!important}
.tbl{height:auto;min-height:392px}
"""
