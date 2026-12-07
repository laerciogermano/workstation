import re
b=open('build2.py').read(); e=open('extra2.py').read()
def flat(s):
    for a,c in [('logo-neg-t','logo-neg-flat-t'),('simbolo-neg-t','simbolo-neg-flat-t'),('logo-t','logo-flat-t'),('simbolo-t','simbolo-flat-t'),('app-icon','app-icon-flat')]:
        s=re.sub(r'(?<![\w-])'+a+r'(?=["\.])',c,s)
    return s
b=flat(b); e=flat(e)
e=e.replace('simbolo-neg-flat-t.png" class="wm"','simbolo-tom-t.png" class="wm"')
b=b.replace('Versão 1.0','Versão 2.0').replace('exec(open(\'extra2.py\')','exec(open(\'extra3.py\')')
b=b.replace('{I("negativa-tile","width:100%;height:100%;object-fit:cover;position:absolute;inset:0")}','{I("logo-neg-flat-t","width:82%")}')
b=b.replace('em degradê do azul tech ao marinho','em duas cores sólidas, azul tech e azul marinho')
b=b.replace(' O degradê, quando usado, vai do ciano ao azul tech e ao marinho, como no símbolo.',' Todas as aplicações usam cores chapadas, sem degradês, sombras ou texturas.')
b=b.replace('"Instagram")','"Instagram")')
# papelaria
lines=b.split('\n')
def rep(key,new):
    for i,l in enumerate(lines):
        if l.startswith('pg("06 Aplicações","",T("06 · Aplicações","'+key): lines[i]=new; return
    raise SystemExit('missing '+key)
rep('Papelaria','''pg("06 Aplicações","",T("06 · Aplicações","Papelaria e sinalização")+PAP)''')
rep('Comunicação institucional','''pg("06 Aplicações","",T("06 · Aplicações","Comunicação institucional","Fundo marinho chapado, texto branco e uma única palavra de destaque em ciano.")+INST)''')
b='\n'.join(lines)
e+='''
PAP=f\'\'\'<div class="tbl" style="gap:36px"><figure><div class="art navy" style="width:340px;height:220px">{mark(260,-50,-40,1)}<img src="assets/logo-neg-flat-t.png" class="lg2" style="width:130px"><div class="tx" style="bottom:20px"><small style="margin:0">techsail.com.br</small></div></div></figure><figure><div class="art white" style="width:340px;height:220px"><img src="assets/logo-flat-t.png" style="position:absolute;left:24px;top:22px;width:110px"><div class="ci"><b>Nome Sobrenome</b><span>Gerente de Contas</span><span>nome@techsail.com.br</span><span>+55 11 0000-0000</span></div></div></figure><figure><div class="fac"><div class="plate"><img src="assets/logo-neg-flat-t.png" style="width:190px"></div><div class="win"><i></i><i></i><i></i><i></i><i></i><i></i></div></div></figure></div>
<div class="caps"><div><b>Cartão de visita · frente</b>85 × 55 mm · cor chapada marinho</div><div><b>Cartão de visita · verso</b>85 × 55 mm · papel branco fosco</div><div><b>Fachada</b>Placa marinho com logotipo negativo</div></div>\'\'\'
INST=f\'\'\'<div class="ap3"><figure><div class="art navy" style="width:560px;height:340px">{mark(330,-70,-60,1)}<div class="tx" style="left:36px;bottom:auto;top:110px;display:flex;gap:20px"><i style="width:2px;background:#4A6290"></i><h3 style="font-size:30px;font-weight:500;max-width:300px">Navegando por soluções, conectando <em>negócios.</em></h3></div></div><figcaption>Peça institucional · assinatura de campanha</figcaption></figure><div class="rules"><h5>Regras</h5><ul><li>Texto sempre alinhado à esquerda.</li><li>Uma palavra de destaque por mensagem.</li><li>Filete vertical fino separa o título da composição.</li><li>Fundos chapados: sem degradês, sombras ou texturas.</li></ul></div></div>\'\'\'
'''
e+='''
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
'''
# css override in build: EXTRA_CSS2 is concatenated in css assembly; ensure PAP/INST defined before use
b=b.replace("exec(open('extra3.py').read())","exec(open('extra3.py').read())")
b=b.replace('manual-techsail.html','manual-techsail-v2.html')
b=b.replace('<title>TECHSAIL · Manual da marca</title>','<title>TECHSAIL · Manual da marca v2</title>')
exec(open('refine.py').read())
open('build3.py','w').write(b); open('extra3.py','w').write(e)
