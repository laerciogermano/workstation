P=[]
def A(n,st=""): return f'<img class="m" src="assets/{n}.png" style="{st}">'
def pg(cls,h,n): P.append(f'<section class="pg {cls}">{h}<div class="ft"><span>TECHSAIL · Manual da marca</span><span>{n:02d}</span></div></section>')

P.append(f'''<section class="pg cover"><div class="wv"></div><div class="wv2"></div>{A("logo-t","width:900px")}<div class="rule"></div><p class="tl">Manual da marca</p><p class="sm">Versão 1.0 · dezembro de 2026</p></section>''')

pg("",f'''<div class="k">01 · Essência</div><h2>Tecnologia que impulsiona <b>negócios.</b></h2>
<div class="c3"><div><h4>Quem somos</h4><p>Fornecimento de produtos e serviços tecnológicos B2B.</p></div><div><h4>Posicionamento</h4><p>Parceira estratégica que conecta empresas às soluções certas, com estabilidade e performance.</p></div><div><h4>Assinaturas</h4><p class="big">Tecnologia que impulsiona <b>negócios.</b></p><p class="big">Navegando por soluções, conectando <b>negócios.</b></p></div></div>
<div class="vals"><div style="background:#0B1F44"><b>Confiança</b>Estabilidade</div><div style="background:#007BFF"><b>Inovação</b>Performance</div><div style="background:#00C2FF;color:#0B1F44"><b>Agilidade</b>Conexão</div><div style="background:#E5E7EB;color:#0B1F44"><b>Equilíbrio</b>Sofisticação</div></div>''',2)

pg("",f'''<div class="k">02 · Logotipo</div><h2>A marca principal</h2>
<div class="row"><div class="box" style="flex:1.7;height:330px">{A("logo-t","width:92%")}</div><div class="side"><h4>Símbolo</h4><p>Um veleiro estilizado em velas e casco, em degradê de azul tech a marinho: direção, velocidade e progresso.</p><h4>Nome</h4><p>TECHSAIL em caixa-alta, <b>TECH</b> em azul marinho e <b style="color:#007BFF">SAIL</b> em azul tech.</p><h4>Descritor</h4><p>“Fornecimento de produtos e serviços tecnológicos B2B”, sempre abaixo do nome.</p></div></div>''',3)

pg("",f'''<div class="k">03 · Versões</div><h2>Aplicações do logotipo</h2>
<div class="g3"><div class="box h">{A("logo-t","width:92%")}<i>Principal · fundo claro</i></div><div class="box h" style="background:none;box-shadow:none;padding:0">{A("logo-escuro","width:100%;border-radius:14px")}<i style="position:absolute;bottom:-26px">Sobre fundo marinho</i></div><div class="box h">{A("logo-vertical-t","height:180px")}<i>Vertical · monocromática</i></div></div>
<div class="g3" style="margin-top:46px"><div class="box h2">{A("app-icon","height:130px;border-radius:30px")}<i>Ícone de aplicativo</i></div><div class="side2" style="grid-column:span 2"><h4>Uso correto</h4><p>Use a versão principal sobre branco ou cinza claro, a versão escura sobre azul marinho e a monocromática quando houver apenas uma cor de impressão. O símbolo isolado fica restrito a ícones, avatares e favicon.</p><h4>Evite</h4><p>Distorcer, girar, trocar as cores, aplicar sombras ou usar a versão colorida sobre fundos de baixo contraste.</p></div></div>''',4)

pg("",f'''<div class="k">04 · Cores</div><h2>Paleta de cores</h2>
<div class="pal">
<div><span style="background:#0B1F44"></span><b>Azul Marinho</b>#0B1F44<br>RGB 11 31 68<em>Confiança<br>Estabilidade</em></div>
<div><span style="background:#007BFF"></span><b>Azul Tech</b>#007BFF<br>RGB 0 123 255<em>Inovação<br>Performance</em></div>
<div><span style="background:#00C2FF"></span><b>Ciano</b>#00C2FF<br>RGB 0 194 255<em>Agilidade<br>Conexão</em></div>
<div><span style="background:#E5E7EB"></span><b>Cinza</b>#E5E7EB<br>RGB 229 231 235<em>Equilíbrio<br>Sofisticação</em></div></div>
<div class="prop"><i style="flex:45;background:#0B1F44"></i><i style="flex:25;background:#007BFF"></i><i style="flex:10;background:#00C2FF"></i><i style="flex:20;background:#E5E7EB"></i></div>
<p>Proporção sugerida: marinho 45% · azul tech 25% · cinza 20% · ciano 10%. O degradê vai do ciano ao azul tech e ao marinho, como no símbolo; fundos claros usam branco com ondas suaves em azul.</p>''',5)

pg("",f'''<div class="k">05 · Tipografia</div><h2>Texto claro, títulos firmes</h2>
<div class="row"><div class="box" style="flex:1;height:300px;align-items:flex-start;padding:34px;flex-direction:column;justify-content:center"><div style="font:600 84px 'Montserrat','Avenir Next','Helvetica Neue';color:#0B1F44;line-height:1">Aa</div><h4 style="margin-top:20px">Montserrat · títulos e textos</h4><p>Semibold 600 para títulos, Medium 500 para subtítulos, Regular 400 para textos. Palavras-chave em azul tech.</p></div>
<div class="box" style="flex:1.2;height:300px;padding:34px;flex-direction:column;align-items:flex-start;justify-content:center">{A("assinatura-t","width:100%")}</div></div>
<p style="margin-top:22px">Alternativas de sistema: Avenir Next, Helvetica Neue ou Arial. O descritor da marca usa caixa-alta com espaçamento aberto.</p>''',6)

pg("",f'''<div class="k">06 · Iconografia</div><h2>Pilares da marca</h2>
<div class="box" style="height:210px;margin-bottom:26px">{A("icones-t","width:94%")}</div>
<p>Ícones lineares, traço fino e cantos arredondados em azul marinho, separados por filetes verticais finos. Nomes dos pilares: Produtos Tecnológicos, Soluções em Nuvem, Serviços Especializados, Parceria Estratégica e Crescimento Sustentável.</p>''',7)

pg("",f'''<div class="k">07 · Aplicações</div><h2>A marca em uso</h2>
<div class="ap"><div><img src="assets/cartoes.png"><i>Papelaria</i></div><div><img src="assets/fachada.png"><i>Fachada</i></div><div><img src="assets/banner.png"><i>Peça institucional</i></div></div>''',8)

css="""@page{size:1280px 720px;margin:0}*{box-sizing:border-box;margin:0}body{font-family:Montserrat,'Avenir Next','Helvetica Neue',Arial,sans-serif;color:#0B1F44;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:1280px;height:720px;padding:64px 80px;position:relative;overflow:hidden;page-break-after:always;background:#F8F9FC}
.m{display:block}.wv{position:absolute;right:-60px;top:-120px;width:520px;height:900px;background:linear-gradient(160deg,#CFE2FB,#F8F9FC 80%);border-radius:70% 0 0 70%/60% 0 0 60%;transform:rotate(14deg)}.wv2{position:absolute;right:-200px;top:470px;width:560px;height:420px;background:linear-gradient(200deg,#B7D3F7,#F8F9FC 75%);border-radius:60% 0 0 0/80% 0 0 0;transform:rotate(-8deg)}.cover>*{position:relative}
.cover{display:flex;flex-direction:column;justify-content:center}.rule{width:70px;height:3px;background:#007BFF;margin:46px 0 22px}.tl{font-size:34px;font-weight:600}.sm{color:#6B7690;margin-top:8px;font-size:15px}
.ft{position:absolute;left:80px;right:80px;bottom:26px;display:flex;justify-content:space-between;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7A8499}
.k{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#007BFF;font-weight:700;margin-bottom:14px}
h2{font-size:40px;font-weight:600;line-height:1.15;margin-bottom:32px}h2 b,.big b{color:#007BFF;font-weight:700}
h4{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#007BFF;margin:0 0 6px}p{font-size:15px;line-height:1.6;color:#33415C;margin-bottom:14px}.big{font-size:20px;font-weight:600;line-height:1.35;color:#0B1F44}
.c3{display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:44px;margin-bottom:34px}
.vals{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.vals div{color:#fff;padding:26px 22px;border-radius:16px;font-size:14px}.vals b{display:block;font-size:20px;margin-bottom:6px}
.row{display:flex;gap:40px;align-items:flex-start}.side{flex:1}.side2 p{max-width:620px}
.box{background:#fff;border-radius:18px;box-shadow:0 0 0 1px #E1E6EF;display:flex;align-items:center;justify-content:center;position:relative}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.box.h{height:210px;flex-direction:column;gap:14px}.box.h2{height:190px;flex-direction:column;gap:14px}
.box i,.ap i{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#7A8499;font-style:normal}.box.h i{position:absolute;bottom:14px}.box.h2 i{position:absolute;bottom:14px}.box.h{padding-bottom:30px}
.pal{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-bottom:26px}.pal div{font-size:13px;line-height:1.7;color:#33415C}.pal span{display:block;height:130px;border-radius:22px;margin-bottom:14px}.pal b{display:block;color:#0B1F44;font-size:16px}.pal em{display:block;font-style:normal;margin-top:10px;padding-top:10px;border-top:1px solid #D5DBE6;font-weight:600;color:#0B1F44;font-size:12px;line-height:1.5}
.prop{display:flex;height:16px;border-radius:8px;overflow:hidden;margin-bottom:16px}
.ap{display:grid;grid-template-columns:519fr 609fr 525fr;gap:20px}.ap img{width:100%;height:auto;border-radius:18px;display:block}.ap i{display:block;margin-top:12px;text-align:center}
"""
open("manual-techsail.html","w").write(f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>TECHSAIL · Manual da marca</title><style>{css}</style></head><body>{"".join(P)}</body></html>')
