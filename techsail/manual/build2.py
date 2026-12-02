def lum(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    c=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in c]
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b):
    la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+.05)/(lb+.05)
def hsl(h):
    import colorsys
    r,g,b=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    H,L,S=colorsys.rgb_to_hls(r,g,b); return f"{round(H*360)}° {round(S*100)}% {round(L*100)}%"
COL=[("Azul Marinho","#0B1F44","Confiança e estabilidade","Primária. Texto, fundos escuros, logotipo."),
("Azul Tech","#007BFF","Inovação e performance","Primária. Destaques e títulos de grande porte."),
("Ciano","#00C2FF","Agilidade e conexão","Apoio. Detalhes e realces sobre marinho."),
("Cinza","#E5E7EB","Equilíbrio e sofisticação","Neutra. Superfícies, divisórias, fundos.")]
def rgb(h): return " ".join(str(int(h[i:i+2],16)) for i in (1,3,5))
P=[];N=[0]
def I(n,st=""): return f'<img src="assets/{n}.png" style="{st}">'
def pg(sec,title,body,cls=""):
    N[0]+=1
    P.append(f'<section class="pg {cls}"><header><b>TECHSAIL</b><span>{sec}</span></header><main>{body}</main><footer><span>Manual da marca · Versão 1.0</span><span>{N[0]+1:02d}</span></footer></section>')
def T(k,t,lead=""): return f'<div class="t"><div class="k">{k}</div><h2>{t}</h2>{f"<p class=lead>{lead}</p>" if lead else ""}</div>'

WAVE="background:linear-gradient(135deg,#0F2D63 0%,#0B1F44 55%,#08183A 100%)"
def wv(extra=""): return f'<svg class="wvs" viewBox="0 0 400 400" preserveAspectRatio="xMaxYMax slice" style="{extra}"><defs><linearGradient id="wg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#007BFF" stop-opacity=".0"/><stop offset="1" stop-color="#00C2FF" stop-opacity=".55"/></linearGradient></defs><path d="M400 0 C330 110 300 230 230 400 L400 400Z" fill="url(#wg)" opacity=".55"/><path d="M400 40 C360 150 340 260 300 400 L400 400Z" fill="url(#wg)"/></svg>'
NOTE='<p class="note" style="margin-top:12px">Peças ilustrativas. Textos, endereços e dados de contato são exemplos de aplicação.</p>'
def cap(t): return f'<figcaption>{t}</figcaption>'

# IMPRESSOS
imp=f'''<div class="imp">
<figure><div class="a5 navy">{wv()}<img src="assets/logo-neg-t.png" class="lgo" style="width:150px"><div class="hd"><small>Soluções corporativas</small><b>Tecnologia que impulsiona <i>negócios.</i></b></div></div>{cap("Panfleto A5 · frente")}</figure>
<figure><div class="a5 white"><img src="assets/logo-t.png" style="width:130px;display:block"><div class="pl"><div><span></span>Produtos tecnológicos</div><div><span></span>Soluções em nuvem</div><div><span></span>Serviços especializados</div><div><span></span>Parceria estratégica</div></div><div class="ctt"><b>Fale com um especialista</b>techsail.com.br</div></div>{cap("Panfleto A5 · verso")}</figure>
<figure><div class="a4"><img src="assets/logo-t.png" style="width:110px;display:block"><div class="ln"></div><div class="ln s"></div><div class="ln s"></div><div class="ln"></div><div class="ln s"></div><div class="ftr"></div></div>{cap("Papel timbrado A4")}</figure></div>'''

# REDES
def post(cls,inner): return f'<div class="post {cls}">{inner}</div>'
p1=post("navy",wv()+'<img src="assets/logo-neg-t.png" class="lgo" style="width:96px"><div class="hd"><b>Tecnologia que impulsiona <i>negócios.</i></b></div>')
p2=post("white",'<img src="assets/simbolo-t.png" class="lgo" style="width:34px"><div class="hd dk"><small>Nuvem</small><b>Infraestrutura que acompanha o crescimento da sua empresa.</b></div><div class="bar"></div>')
p3=post("blue",'<img src="assets/logo-branco-t.png" class="lgo" style="width:96px"><div class="hd"><b>Navegando por soluções, conectando negócios.</b></div>')
story=f'<div class="story navy">{wv()}<img src="assets/logo-neg-t.png" style="width:100px;position:absolute;left:18px;top:26px"><div class="hd" style="left:18px;right:18px;bottom:60px"><small>Soluções corporativas</small><b>Tecnologia que impulsiona <i>negócios.</i></b></div><div class="cta">Saiba mais</div></div>'
soc=f'''<div class="soc"><figure><div class="ig"><div class="igh"><img src="assets/app-icon.png" class="av"><span><b>techsail</b></span></div>{p1}<div class="igf">♡ &nbsp;○ &nbsp;➤</div></div>{cap("Feed · posts 1:1, três variações")}</figure>
<div class="trio">{p2}{p3}</div><figure>{story}{cap("Stories 9:16")}</figure></div>'''

# LINKEDIN
ln=f'''<div class="lin"><div class="card li"><div class="lcov">{wv()}<div class="ct"><img src="assets/logo-neg-t.png" style="width:220px"></div><div class="tg">Tecnologia que impulsiona <i>negócios.</i></div></div><div class="pf"><img src="assets/app-icon.png" class="av2"><div><b>TECHSAIL</b><span>Fornecimento de produtos e serviços tecnológicos B2B</span></div><div class="btn">Seguir</div></div></div>
<div class="card pst"><div class="ph"><img src="assets/app-icon.png" class="av3"><div><b>TECHSAIL</b><span>Patrocinado</span></div></div><p>Como a infraestrutura em nuvem reduz custos e aumenta a previsibilidade da operação. Veja o guia completo.</p><div class="pimg navy">{wv()}<img src="assets/logo-neg-t.png" class="lgo" style="width:100px"><div class="hd"><small>Guia</small><b>Nuvem para empresas em crescimento</b></div></div></div></div>'''

# VESTUARIO
TEE='<path d="M95 20 L20 55 L45 112 L76 96 L76 282 L224 282 L224 96 L255 112 L280 55 L205 20 Q150 56 95 20Z"/>'
def tee(fill,logo,stroke=""): return f'<div class="tee"><svg viewBox="0 0 300 300"><g fill="{fill}" {stroke}>{TEE}</g></svg><img src="assets/{logo}" style="width:54px;left:158px;top:78px"></div>'
polo=f'<div class="tee"><svg viewBox="0 0 300 300"><g fill="#fff" stroke="#D5D9E0" stroke-width="1.5">{TEE}</g><path d="M122 22 L150 62 L178 22" fill="#EEF1F6" stroke="#D5D9E0" stroke-width="1.5"/></svg><img src="assets/simbolo-t.png" style="width:36px;left:176px;top:88px"></div>'
eco=f'<div class="eco"><div class="hdl"></div><div class="bag"><img src="assets/logo-t.png" style="width:128px"></div></div>'
cup=f'<div class="mug"><div class="mb"><img src="assets/simbolo-neg-t.png" style="width:52px"></div><div class="mh"></div></div>'
ves=f'<div class="ves"><figure>{tee("#0B1F44","simbolo-neg-t.png")}{cap("Camiseta · marinho")}</figure><figure>{polo}{cap("Polo · branca")}</figure><figure>{eco}{cap("Ecobag · cinza")}</figure><figure>{cup}{cap("Caneca · marinho")}</figure></div>'

# DIGITAL
land=f'''<div class="bw"><div class="bar2"><i></i><i></i><i></i><span>techsail.com.br</span></div><div class="lp"><div class="nv"><img src="assets/logo-t.png" style="width:120px"><div class="mn"><span>Produtos</span><span>Soluções</span><span>Serviços</span><span>Parcerias</span></div><div class="nb">Fale conosco</div></div>
<div class="hero navy">{wv()}<div class="ht"><small>Fornecimento de produtos e serviços tecnológicos B2B</small><b>Tecnologia que impulsiona <i>negócios.</i></b><div class="b2">Solicitar proposta</div></div></div>
<div class="pil"><div><span></span>Produtos<br>Tecnológicos</div><div><span></span>Soluções<br>em Nuvem</div><div><span></span>Serviços<br>Especializados</div><div><span></span>Parceria<br>Estratégica</div><div><span></span>Crescimento<br>Sustentável</div></div></div></div>'''
mail=f'''<div class="mail"><div class="mh2"><img src="assets/logo-t.png" style="width:100px"></div><div class="mb2"><h6>Proposta comercial</h6><div class="l1"></div><div class="l1 s"></div><div class="l1 m"></div><div class="b2" style="margin-top:14px">Ver proposta</div></div><div class="mf"><img src="assets/simbolo-t.png" style="width:20px"><span>TECHSAIL · Fornecimento de produtos e serviços tecnológicos B2B</span></div></div>'''
dig=f'<div class="dig"><figure>{land}{cap("Landing page")}</figure><figure>{mail}{cap("E-mail marketing")}</figure></div>'


EXTRA_CSS="""
.navy{background:linear-gradient(135deg,#0F2D63 0%,#0B1F44 55%,#08183A 100%);position:relative;overflow:hidden}.wvs{position:absolute;right:0;bottom:0;width:100%;height:100%}
.hd{position:absolute;left:20px;right:20px;bottom:22px;color:#fff;z-index:2}.hd small{display:block;font-size:8px;letter-spacing:.14em;text-transform:uppercase;color:#9FB2D6;margin-bottom:8px;font-weight:500}.hd b{display:block;font-size:20px;font-weight:600;line-height:1.2}.hd i{font-style:normal;color:#00C2FF}.hd.dk{color:#0B1F44}.hd.dk small{color:#007BFF}
.lgo{position:absolute;left:20px;top:20px;z-index:2}
.imp{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;align-items:end}.a5,.a4{width:290px;height:410px;box-shadow:0 1px 3px rgba(11,31,68,.2),0 12px 28px -8px rgba(11,31,68,.25)}.a5.white,.a4{background:#fff;padding:26px;position:relative}.a5 .hd b{font-size:26px}
.pl{margin-top:70px}.pl div{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:500;padding:11px 0;border-top:1px solid #E1E5EC}.pl span{width:6px;height:6px;background:#007BFF}.ctt{position:absolute;left:26px;bottom:26px;font-size:11px;color:#4A5570;line-height:1.7}.ctt b{display:block;color:#0B1F44;font-size:14px;font-weight:600}
.a4{width:290px}.ln{height:7px;background:#E5E7EB;margin-top:16px}.ln.s{width:70%}.ln:first-of-type{margin-top:60px}.ftr{position:absolute;left:0;right:0;bottom:0;height:10px;background:#0B1F44}
.soc{display:grid;grid-template-columns:238px 1fr 190px;gap:28px;align-items:start}.ig{background:#fff;box-shadow:0 0 0 1px #E1E5EC;width:238px}.igh{display:flex;align-items:center;gap:8px;padding:8px 10px;font-size:11px}.av{width:24px;height:24px;border-radius:50%;object-fit:cover}.igf{padding:8px 10px;font-size:13px;color:#0B1F44}
.post{width:100%;aspect-ratio:1;position:relative;overflow:hidden}.post.white{background:#fff;box-shadow:0 0 0 1px #E1E5EC}.post.blue{background:#007BFF}.post .bar{position:absolute;left:20px;bottom:0;width:36px;height:5px;background:#007BFF}.post.white .hd{bottom:30px}.post b{font-size:15px}.ig .post b{font-size:17px}
.trio{display:grid;gap:18px;grid-template-columns:1fr 1fr}.trio .post{width:100%}.trio .post .hd b{font-size:14px}
.story{width:190px;aspect-ratio:9/16;position:relative;overflow:hidden;box-shadow:0 12px 28px -8px rgba(11,31,68,.3)}.story .hd b{font-size:19px}.cta{position:absolute;left:18px;right:18px;bottom:16px;height:30px;background:#fff;color:#0B1F44;font-size:10px;font-weight:600;display:flex;align-items:center;justify-content:center;z-index:2}
.lin{display:grid;grid-template-columns:1.6fr 1fr;gap:36px;align-items:start}.card{background:#fff;box-shadow:0 0 0 1px #E1E5EC}.lcov{height:200px;position:relative;overflow:hidden;background:linear-gradient(135deg,#0F2D63,#0B1F44 55%,#08183A)}.lcov .ct{position:absolute;left:36px;top:34px;z-index:2}.lcov .tg{position:absolute;left:36px;bottom:28px;color:#fff;font-size:22px;font-weight:600;z-index:2}.tg i{font-style:normal;color:#00C2FF}
.pf{display:flex;align-items:center;gap:16px;padding:16px 24px 20px;position:relative}.av2{width:76px;height:76px;margin-top:-52px;border:3px solid #fff;position:relative;z-index:3;border-radius:6px}.pf b{font-size:17px;font-weight:600;display:block}.pf span{font-size:11px;color:#6B7690}.btn{margin-left:auto;background:#007BFF;color:#fff;font-weight:600;font-size:12px;padding:9px 22px;border-radius:20px}
.pst .ph{display:flex;gap:10px;align-items:center;padding:14px}.av3{width:38px;height:38px;border-radius:4px}.pst b{font-size:13px;font-weight:600;display:block}.pst .ph span{font-size:10px;color:#6B7690}.pst p{padding:0 14px 12px;font-size:12px;line-height:1.5}.pimg{height:190px}.pimg .hd b{font-size:16px}
.ves{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}.ves figure>div{height:340px;overflow:hidden;background:#F1F3F7;position:relative;display:flex;align-items:center;justify-content:center}.tee{position:relative;width:100%;height:340px;background:#F1F3F7;display:flex;align-items:center;justify-content:center}.tee svg{width:250px;filter:drop-shadow(0 8px 10px rgba(11,31,68,.18))}.tee img{position:absolute;width:54px;transform:translate(-50%,0);left:50%!important}
.ves .tee img{left:56%!important;top:112px!important;transform:none}
.eco{position:relative;margin-top:30px}.bag{width:190px;height:230px;background:#E5E7EB;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 14px rgba(11,31,68,.2)}.hdl{position:absolute;left:50%;top:-46px;width:90px;height:70px;border:8px solid #C9CED8;border-bottom:none;border-radius:50px 50px 0 0;transform:translateX(-50%)}
.mug{display:flex;align-items:center;position:relative}.mb{width:160px;height:190px;background:linear-gradient(90deg,#08183A,#0F2D63,#08183A);display:flex;align-items:center;justify-content:center;border-radius:6px 6px 14px 14px}.mh{width:52px;height:100px;border:12px solid #0B1F44;border-left:none;border-radius:0 60px 60px 0;margin-left:-4px}
.dig{display:grid;grid-template-columns:1.9fr 1fr;gap:30px;align-items:start}.bw{box-shadow:0 1px 3px rgba(11,31,68,.2),0 12px 28px -8px rgba(11,31,68,.25);background:#fff}.bar2{height:26px;background:#EEF1F6;display:flex;align-items:center;gap:6px;padding:0 12px}.bar2 i{width:8px;height:8px;border-radius:50%;background:#C9CED8}.bar2 span{margin-left:16px;background:#fff;font-size:9px;color:#6B7690;padding:3px 80px 3px 10px;border-radius:10px}
.lp{height:370px;position:relative}.nv{display:flex;align-items:center;padding:14px 26px}.mn{display:flex;gap:22px;margin-left:50px;font-size:10px;font-weight:500;color:#4A5570}.nb{margin-left:auto;font-size:10px;font-weight:600;border:1px solid #0B1F44;padding:7px 14px}
.hero{height:200px}.ht{position:absolute;left:26px;top:34px;color:#fff;z-index:2;max-width:330px}.ht small{display:block;font-size:8px;letter-spacing:.14em;text-transform:uppercase;color:#9FB2D6;margin-bottom:12px}.ht b{font-size:28px;font-weight:600;line-height:1.15;display:block}.ht i{font-style:normal;color:#00C2FF}.b2{display:inline-block;background:#007BFF;color:#fff;font-size:10px;font-weight:700;padding:10px 20px;margin-top:20px}.ht .b2{margin-top:18px}
.pil{display:grid;grid-template-columns:repeat(5,1fr);gap:0;padding:20px 26px;font-size:10px;font-weight:600;line-height:1.35}.pil div{border-left:1px solid #E1E5EC;padding-left:12px}.pil div:first-child{border:none;padding:0}.pil span{display:block;width:22px;height:22px;border:2px solid #0B1F44;border-radius:5px;margin-bottom:8px}
.mail{background:#fff;box-shadow:0 1px 3px rgba(11,31,68,.2),0 12px 28px -8px rgba(11,31,68,.25)}.mh2{padding:20px 24px;border-bottom:1px solid #E1E5EC}.mb2{padding:26px 24px}.mb2 h6{font-size:20px;font-weight:600;margin-bottom:18px;line-height:1.2}.l1{height:7px;background:#E5E7EB;margin-top:10px}.l1.s{width:75%}.l1.m{width:55%}.mf{background:#0B1F44;color:#9FB2D6;padding:16px 24px;display:flex;gap:10px;align-items:center;font-size:8px;letter-spacing:.08em}.mf img{filter:brightness(0) invert(1)}
.imp figure,.soc figure,.ves figure,.dig figure{margin:0}.pg figure figcaption{margin-top:12px}
"""

exec(open('extra2.py').read())
# capa
P.append(f'''<section class="pg cover"><div class="cl">{I("logo-t","width:760px")}</div><div class="cb"><div><h1>Manual da marca</h1><p>Diretrizes de identidade visual</p></div><div class="meta"><span>Versão 1.0</span><span>Dezembro de 2026</span></div></div></section>''')

secs=["Plataforma","Logotipo","Cor","Tipografia","Iconografia","Aplicações"]
toc=[("01","Plataforma da marca","Propósito, posicionamento e assinaturas","3"),("02","Logotipo","Anatomia, área de proteção, tamanhos, versões e usos incorretos","4"),("03","Cor","Paleta, especificações e acessibilidade","10"),("04","Tipografia","Família tipográfica e hierarquia","13"),("05","Iconografia","Ícones dos pilares","14"),("06","Aplicações","Papelaria, impressos, redes sociais, vestuário e ambiente digital","15")]
pg("Sumário","",T("Conteúdo","Sumário")+'<div class="toc">'+"".join(f'<div><i>{a}</i><b>{b}</b><span>{c}</span><em>{d}</em></div>' for a,b,c,d in toc)+'</div>')

pg("01 Plataforma","",T("01 · Plataforma da marca","Tecnologia que impulsiona negócios.","A TECHSAIL fornece produtos e serviços tecnológicos para empresas. A marca existe para reduzir a complexidade da tecnologia e conectar cada negócio à solução adequada.")+
'<div class="cols"><div><h5>Posicionamento</h5><p>Parceira estratégica de tecnologia B2B, com foco em estabilidade, desempenho e relação de longo prazo.</p></div><div><h5>Assinatura principal</h5><p class="sig">Tecnologia que impulsiona <b>negócios.</b></p></div><div><h5>Assinatura de campanha</h5><p class="sig">Navegando por soluções, conectando <b>negócios.</b></p></div></div>'+
'<div class="rows">'+"".join(f'<div><b>{a}</b><span>{b}</span></div>' for a,b in [("Confiança","Estabilidade em cada entrega"),("Inovação","Performance como critério"),("Agilidade","Conexão entre pessoas e soluções"),("Equilíbrio","Sofisticação sem excesso")])+'</div>')

pg("02 Logotipo","",T("02 · Logotipo","Versão principal","O logotipo combina símbolo, nome e descritor. É a forma preferencial de assinatura da marca e deve ser usada sempre que o espaço permitir.")+f'<div class="stage">{I("logo-t","width:760px")}</div>')

# anatomia
pg("02 Logotipo","",T("02 · Logotipo","Anatomia")+f'''<div class="anat"><div class="lg">{I("logo-t","width:830px;display:block")}
<div class="br" style="left:10px;width:240px;top:-14px"></div><div class="lb" style="left:10px;top:-40px">1 Símbolo</div>
<div class="br" style="left:285px;width:535px;top:-14px"></div><div class="lb" style="left:285px;top:-40px">2 Nome</div>
<div class="br" style="left:300px;width:515px;top:222px"></div><div class="lb" style="left:300px;top:230px">3 Descritor</div></div></div>
<div class="cols" style="margin-top:84px"><div><h5>1 · Símbolo</h5><p>Veleiro em duas velas e casco, em degradê do azul tech ao marinho. Pode ser usado isolado apenas em ícones, avatares e favicon.</p></div><div><h5>2 · Nome</h5><p>TECHSAIL em caixa-alta, com <b>TECH</b> em azul marinho e <b style="color:#007BFF">SAIL</b> em azul tech.</p></div><div><h5>3 · Descritor</h5><p>Fornecimento de produtos e serviços tecnológicos B2B. Em caixa-alta, espaçamento aberto, em duas linhas.</p></div></div>''')

# área de proteção
pg("02 Logotipo","",T("02 · Logotipo","Área de proteção","Mantenha ao redor do logotipo um espaço livre equivalente à altura da letra T do nome (x). Nenhum texto, imagem ou elemento gráfico pode entrar nessa área.")+f'''<div class="cs"><div class="csb"><div class="lg" style="width:830px">{I("logo-t","width:830px;display:block")}</div>
<span class="x" style="left:0;top:0;width:75px;height:75px"></span><span class="x" style="right:0;bottom:0;width:75px;height:75px"></span>
<span class="xl" style="left:22px;top:26px">x</span><span class="xl" style="right:26px;bottom:26px">x</span></div></div>''')

# tamanhos mínimos
pg("02 Logotipo","",T("02 · Logotipo","Tamanho mínimo","Abaixo destes valores o descritor e os detalhes do símbolo perdem legibilidade. Nesses casos, use a versão sem descritor ou apenas o símbolo.")+f'''<div class="mins"><div>{I("logo-t","width:200px")}<h5>Logotipo completo</h5><p>200 px · 50 mm</p></div><div>{I("logo-sem-descritor-t","width:110px;margin-bottom:60px")}<h5>Logotipo sem descritor</h5><p>110 px · 28 mm</p></div><div>{I("app-icon","width:48px;border-radius:11px;margin-bottom:66px")}<h5>Símbolo / ícone</h5><p>24 px · 7 mm</p></div></div><p class="note">Valores de referência para tela (px) e impressão (mm). Em ampliações, não há limite máximo.</p>''')

# versões
pg("02 Logotipo","",T("02 · Logotipo","Versões")+f'''<div class="ver"><div class="v w">{I("logo-t","width:82%")}<span>Positiva · fundos claros</span></div><div class="v d">{I("negativa-tile","width:100%;height:100%;object-fit:cover;position:absolute;inset:0")}<span>Negativa · fundo azul marinho</span></div><div class="v w">{I("logo-vertical-t","height:150px")}<span>Vertical · monocromática</span></div><div class="v w">{I("app-icon","height:130px;border-radius:28px")}<span>Ícone de aplicativo</span></div></div>''')

# usos incorretos
bad=[("Não distorcer","transform:scale(1.35,.7)"),("Não girar","transform:rotate(-12deg)"),("Não alterar as cores","filter:hue-rotate(150deg) saturate(1.6)"),("Não aplicar sombra ou efeitos","filter:drop-shadow(6px 8px 5px rgba(0,0,0,.55))"),("Não reduzir a opacidade","opacity:.3"),("Não usar sobre fundo sem contraste","bg")]
tiles="".join(f'<div class="bd"><div class="bx" style="{"background:#007BFF" if s=="bg" else ""}">{I("logo-t","width:210px;"+("" if s=="bg" else s))}</div><span>{t}</span></div>' for t,s in bad)
pg("02 Logotipo","",T("02 · Logotipo","Usos incorretos")+f'<div class="bads">{tiles}</div>')

# cor
pg("03 Cor","",T("03 · Cor","Paleta","Duas cores primárias sustentam a marca. O ciano e o cinza apoiam a composição e nunca assumem o protagonismo.")+'<div class="sw">'+"".join(f'<div><div class="c" style="background:{h};{"box-shadow:inset 0 0 0 1px #D5D9E0" if h=="#E5E7EB" else ""}"></div><h5>{n}</h5><dl><dt>HEX</dt><dd>{h}</dd><dt>RGB</dt><dd>{rgb(h)}</dd><dt>HSL</dt><dd>{hsl(h)}</dd></dl><p>{u}</p></div>' for n,h,m,u in COL)+'</div><div class="prop"><i style="flex:45;background:#0B1F44"></i><i style="flex:25;background:#007BFF"></i><i style="flex:20;background:#E5E7EB"></i><i style="flex:10;background:#00C2FF"></i></div><p class="note">Proporção de uso: marinho 45 · azul tech 25 · cinza 20 · ciano 10. O degradê, quando usado, vai do ciano ao azul tech e ao marinho, como no símbolo.</p>')

pg("03 Cor","",T("03 · Cor","Valores para impressão","Os valores CMYK e Pantone dependem do substrato e do processo de impressão. Devem ser definidos em prova com o fornecedor e registrados aqui antes da produção em escala.")+'<table class="tb"><tr><th>Cor</th><th>HEX</th><th>CMYK</th><th>Pantone</th></tr>'+"".join(f'<tr><td><i style="background:{h}"></i>{n}</td><td>{h}</td><td class="pend">A definir em prova</td><td class="pend">A definir</td></tr>' for n,h,m,u in COL)+'</table>')

# acessibilidade
combos=[("#FFFFFF","#0B1F44"),("#FFFFFF","#007BFF"),("#0B1F44","#FFFFFF"),("#0B1F44","#00C2FF"),("#007BFF","#FFFFFF"),("#E5E7EB","#0B1F44"),("#00C2FF","#0B1F44"),("#FFFFFF","#00C2FF")]
def lvl(r): return "AAA" if r>=7 else "AA" if r>=4.5 else "AA texto grande" if r>=3 else "Reprovado"
rows="".join(f'<div class="cc"><div class="cs2" style="background:{b};color:{f}">Aa</div><div><b>{r:.1f}:1</b><span class="{"ok" if r>=4.5 else "no"}">{lvl(r)}</span><em>{f} sobre {b}</em></div></div>' for b,f in combos for r in [cr(b,f)])
pg("03 Cor","",T("03 · Cor","Combinações e contraste","Razões de contraste calculadas segundo a WCAG 2.1. Texto corrente exige no mínimo 4,5:1; texto grande (a partir de 24 px, ou 19 px em negrito), 3:1.")+f'<div class="ccs">{rows}</div><p class="note">O ciano sobre branco reprova e não deve ser usado para texto em fundo claro. O azul tech sobre branco, e o branco sobre azul tech, só aprovam em texto grande; para texto corrente use o azul marinho.</p>')

# tipografia
pg("04 Tipografia","",T("04 · Tipografia","Inter","Uma única família sans-serif, em pesos distintos, cobre toda a comunicação, em tela e em impressos. Na ausência da fonte, use Segoe UI, Helvetica Neue ou Arial, nessa ordem.")+f'''<div class="ty"><div class="big">Aa</div><div class="sc">
<div><i>Título 1 · Semibold 600 · 40/46</i><b style="font-size:40px;font-weight:600">Tecnologia que impulsiona negócios.</b></div>
<div><i>Título 2 · Semibold 600 · 28/34</i><b style="font-size:28px;font-weight:600">Soluções em nuvem e serviços especializados</b></div>
<div><i>Subtítulo · Medium 500 · 18/26</i><b style="font-size:18px;font-weight:500">Parceria estratégica para o crescimento sustentável</b></div>
<div><i>Texto · Regular 400 · 15/24</i><b style="font-size:15px;font-weight:400;line-height:24px;color:#33415C">Fornecimento de produtos e serviços tecnológicos B2B, com atendimento próximo e entregas previsíveis.</b></div>
<div><i>Legenda · Medium 500 · 11/16 · caixa-alta +14%</i><b style="font-size:11px;font-weight:500;letter-spacing:.14em;text-transform:uppercase">Fornecimento de produtos e serviços</b></div></div></div>''')

# iconografia
pg("05 Iconografia","",T("05 · Iconografia","Ícones dos pilares","Ícones lineares em azul marinho, traço uniforme e cantos arredondados, sempre acompanhados de rótulo e separados por filetes verticais finos.")+f'<div class="stage" style="height:240px">{I("icones-t","width:940px")}</div><div class="cols"><div><h5>Estilo</h5><p>Contorno, sem preenchimento, sem degradê.</p></div><div><h5>Cor</h5><p>Azul marinho. Azul tech somente para estado ativo.</p></div><div><h5>Tamanho</h5><p>Mínimo de 24 px em tela. Rótulo em Inter Medium.</p></div></div>')

# aplicações
pg("06 Aplicações","",T("06 · Aplicações","Papelaria e sinalização")+f'<div class="ap2"><figure><img src="assets/cartoes.png"><figcaption>Cartão de visita · frente em azul marinho, verso em branco</figcaption></figure><figure><img src="assets/fachada.png"><figcaption>Fachada · logotipo em relevo, sem descritor</figcaption></figure></div>')
pg("06 Aplicações","",T("06 · Aplicações","Impressos","Artes finais apresentadas em escala reduzida. Textos e endereços são exemplos.")+imp)
pg("06 Aplicações","",T("06 · Aplicações","Instagram")+soc)
pg("06 Aplicações","",T("06 · Aplicações","LinkedIn")+ln)
pg("06 Aplicações","",T("06 · Aplicações","Vestuário e brindes")+ves)
pg("06 Aplicações","",T("06 · Aplicações","Ambiente digital")+dig)
pg("06 Aplicações","",T("06 · Aplicações","Comunicação institucional","Fundos em azul marinho recebem texto branco e destaque em ciano. A palavra-chave da mensagem é a única a receber cor.")+f'<div class="ap3"><figure><img src="assets/banner.png"><figcaption>Peça institucional · assinatura de campanha</figcaption></figure><div class="rules"><h5>Regras</h5><ul><li>Texto sempre alinhado à esquerda.</li><li>Uma palavra de destaque por mensagem.</li><li>Filete vertical fino separa o título da composição.</li><li>Ondas em degradê azul como elemento de fundo, nunca sobre o logotipo.</li></ul></div></div>')

css="@font-face{font-family:Inter;font-weight:100 900;font-style:normal;src:url(assets/fonts/inter-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF}@font-face{font-family:Inter;font-weight:100 900;font-style:normal;src:url(assets/fonts/inter-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}"+EXTRA_CSS+EXTRA_CSS2+"""@page{size:1280px 720px;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,'Segoe UI','Helvetica Neue',Arial,sans-serif;font-feature-settings:'cv11','ss03','tnum' 0;-webkit-font-smoothing:antialiased;color:#0B1F44;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:1280px;height:720px;position:relative;overflow:hidden;page-break-after:always;background:#fff}
header{position:absolute;left:72px;right:72px;top:36px;display:flex;justify-content:space-between;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#6B7690;padding-bottom:14px;border-bottom:1px solid #E1E5EC}header b{color:#0B1F44;font-weight:700}
footer{position:absolute;left:72px;right:72px;bottom:30px;display:flex;justify-content:space-between;font-size:10px;letter-spacing:.08em;color:#6B7690}
main{position:absolute;left:72px;right:72px;top:96px;bottom:70px}
.t{margin-bottom:22px;max-width:760px}.k{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#007BFF;font-weight:600;margin-bottom:12px}h2{font-size:34px;font-weight:600;line-height:1.15;letter-spacing:-.02em}.lead{margin-top:14px;font-size:15px;line-height:1.65;color:#4A5570}
h5{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:#0B1F44;margin-bottom:8px}p{font-size:14px;line-height:1.65;color:#4A5570}.note{margin-top:18px;font-size:12px;max-width:760px}
.cover{background:#fff}.cl{position:absolute;left:96px;top:150px}.cb{position:absolute;left:96px;right:96px;bottom:72px;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid #0B1F44;padding-top:26px}.cb h1{font-size:30px;font-weight:600}.cb p{margin-top:6px}.meta{display:flex;gap:40px;font-size:12px;color:#6B7690}
.toc>div{display:grid;grid-template-columns:60px 280px 1fr 40px;padding:20px 0;border-top:1px solid #E1E5EC;align-items:baseline}.toc i{font-style:normal;color:#007BFF;font-size:12px;font-weight:600}.toc b{font-size:18px;font-weight:600}.toc span{font-size:13px;color:#4A5570}.toc em{font-style:normal;font-size:12px;color:#6B7690;text-align:right}.toc>div:last-child{border-bottom:1px solid #E1E5EC}
.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:48px}.sig{font-size:19px;font-weight:600;color:#0B1F44;line-height:1.35}.sig b{color:#007BFF;font-weight:600}
.rows{margin-top:40px;border-top:1px solid #0B1F44}.rows div{display:grid;grid-template-columns:240px 1fr;padding:14px 0;border-bottom:1px solid #E1E5EC;font-size:14px}.rows b{font-weight:600}.rows span{color:#4A5570}
.stage{height:330px;border:1px solid #E1E5EC;display:flex;align-items:center;justify-content:center;background:#fff;margin-bottom:20px}
.anat{height:260px;display:flex;align-items:center;justify-content:center;padding-top:30px}.lg{position:relative}.br{position:absolute;height:8px;border:1px solid #0B1F44;border-bottom:none}.lb{position:absolute;font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase}
.cs{display:flex;justify-content:center;margin-top:10px}.csb{position:relative;padding:75px;outline:1px dashed #007BFF;background:repeating-linear-gradient(0deg,transparent 0 74px,transparent 74px)}.csb .lg{outline:1px solid #D5D9E0}.x{position:absolute;background:rgba(0,123,255,.12);border:1px solid #007BFF}.xl{position:absolute;font-size:13px;font-weight:600;color:#007BFF}
.mins{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #0B1F44}.mins>div{padding:40px 24px 0 0;display:flex;flex-direction:column;align-items:flex-start;min-height:230px}.mins img{margin-bottom:46px}.mins h5{margin-top:auto}
.ver{display:grid;grid-template-columns:1.2fr 1.2fr .8fr .8fr;grid-template-rows:230px;gap:16px}.v{position:relative;display:flex;align-items:center;justify-content:center;border:1px solid #E1E5EC;overflow:hidden;padding-bottom:26px}.v.d{border:none}.v span{position:absolute;bottom:10px;left:12px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#6B7690}.v.d span{color:#B8C4DC;z-index:2}
.bads{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 20px}.bd{}.bx{height:150px;border:1px solid #E1E5EC;display:flex;align-items:center;justify-content:center;overflow:hidden}.bd span{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:12px;font-weight:500}.bd span:before{content:"";width:12px;height:2px;background:#C8102E;display:block}
.sw{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}.sw .c{height:150px;margin-bottom:16px}.sw dl{display:grid;grid-template-columns:44px 1fr;font-size:12px;line-height:1.9;margin:6px 0 10px}.sw dt{color:#6B7690}.sw dd{font-weight:500}.sw p{font-size:12px;line-height:1.5}
.prop{display:flex;height:12px;margin-top:28px}
.tb{width:100%;border-collapse:collapse;font-size:14px}.tb th{text-align:left;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#6B7690;font-weight:600;padding:12px 0;border-bottom:1px solid #0B1F44}.tb td{padding:18px 0;border-bottom:1px solid #E1E5EC}.tb td i{display:inline-block;width:18px;height:18px;margin-right:12px;vertical-align:middle;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}.pend{color:#6B7690}
.ccs{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}.cc{display:flex;gap:14px;align-items:center}.cs2{width:72px;height:72px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:600;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1);flex:none}.cc b{display:block;font-size:17px;font-weight:600}.cc span{display:block;font-size:11px;font-weight:600;margin:2px 0}.cc .ok{color:#0A7A3B}.cc .no{color:#C8102E}.cc em{font-style:normal;font-size:10px;color:#6B7690}
.ty{display:grid;grid-template-columns:260px 1fr;gap:40px}.big{font-size:200px;font-weight:600;line-height:1;color:#0B1F44}.sc>div{padding:14px 0;border-top:1px solid #E1E5EC}.sc i{display:block;font-style:normal;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#6B7690;margin-bottom:6px}.sc b{display:block;line-height:1.2}
.ap2{display:grid;grid-template-columns:519fr 609fr;gap:20px}.ap2 img{width:100%;display:block}figure figcaption{margin-top:10px;font-size:12px;color:#4A5570}
.ap3{display:grid;grid-template-columns:560px 1fr;gap:56px}.ap3 img{width:100%;display:block}.rules ul{list-style:none}.rules li{font-size:14px;line-height:1.5;padding:12px 0;border-top:1px solid #E1E5EC;color:#4A5570}
"""
open("manual-techsail.html","w").write(f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>TECHSAIL · Manual da marca</title><style>{css}</style></head><body>{"".join(P)}</body></html>')
