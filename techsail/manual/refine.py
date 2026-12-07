import re as _re
def sd(txt):
    txt=_re.sub(r'src="assets/logo-flat-t\.png"([^>]*?)width:(\d+)px',lambda m:(f'src="assets/logo-sd-t.png"{m.group(1)}width:{m.group(2)}px' if int(m.group(2))<200 else m.group(0)),txt)
    txt=_re.sub(r'src="assets/logo-neg-flat-t\.png"([^>]*?)width:(\d+)px',lambda m:(f'src="assets/logo-neg-sd-t.png"{m.group(1)}width:{m.group(2)}px' if int(m.group(2))<200 else m.group(0)),txt)
    txt=_re.sub(r'I\("logo-flat-t","width:(\d+)px',lambda m:(f'I("logo-sd-t","width:{m.group(1)}px' if int(m.group(1))<200 else m.group(0)),txt)
    return txt
b=sd(b); e=sd(e)
b=b.replace('logo-sem-descritor-t','logo-sd-t').replace('"background:#007BFF" if s=="bg"','"background:#1B3B7A" if s=="bg"')
e=e.replace('<path d="M84 150 C80 170 70 184 66 192 M316 150 C320 170 330 184 334 192" stroke="{seam}" stroke-opacity=".5" stroke-width="1.4" fill="none"/>','')
e=e.replace('width:225px;height:400px','width:190px;height:338px').replace('<div class="tx" style="bottom:70px">','<div class="tx" style="bottom:56px">')
IC="""IC=['<svg viewBox="0 0 48 48"><path d="M24 5 41 14v20L24 43 7 34V14zM7 14l17 9 17-9M24 23v20"/></svg>','<svg viewBox="0 0 48 48"><path d="M14 36a9 9 0 0 1-1-18 12 12 0 0 1 23 3 7.5 7.5 0 0 1-1 15z"/></svg>','<svg viewBox="0 0 48 48"><path d="M10 28v-6a14 14 0 0 1 28 0v6M8 24h5v10H8zM35 24h5v10h-5zM38 34c0 5-5 7-12 7"/></svg>','<svg viewBox="0 0 48 48"><path d="M4 22l9-8 7 3 6-3 9 8-14 15zM13 14l-5 8M35 14l5 8"/></svg>','<svg viewBox="0 0 48 48"><path d="M7 41h34M10 41V30h6v11M21 41V22h6v19M32 41V14h6v27M10 22l10-8 8 5 11-11"/></svg>']
"""
e=IC+e
for i,t in enumerate(['Produtos<br>','Solu','Servi','Parceria<br>','Crescimento<br>']):
    e=e.replace('<div><span></span>'+t,'<div>{IC[%d]}%s'%(i,t),1)
e=_re.sub(r'<div class="fac">.*?</div></div></figure>','<div class="fac"><div class="band"><img src="assets/logo-neg-flat-t.png" style="width:150px"></div><div class="win"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="gr"></div></div></figure>',e,count=1,flags=_re.S)
e+="""
EXTRA_CSS2+=\"\"\"
.xm{position:absolute;background:rgba(0,123,255,.10);border:1px solid #007BFF;display:flex;align-items:center;justify-content:center}.xm b{font-size:13px;font-weight:600;color:#007BFF}
.fac{width:380px;height:250px;background:#E5E7EB;position:relative;overflow:hidden}.fac .band{position:absolute;left:0;right:0;top:0;height:86px;background:#0B1F44;display:flex;align-items:center;padding-left:28px}.fac .win{position:absolute;left:28px;right:28px;top:112px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.fac .win i{height:78px;background:transparent;border:1.5px solid #AEB7C6}.fac .gr{position:absolute;left:0;right:0;bottom:0;height:16px;background:#CBD2DD}
.pil svg{width:22px;height:22px;fill:none;stroke:#0B1F44;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;margin-bottom:8px;display:block}
.caps,.caps.c3{padding:0!important;grid-template-columns:repeat(3,1fr)!important}.caps.c4{grid-template-columns:repeat(4,1fr)!important}
.tbl{height:auto;min-height:392px}
\"\"\"
"""
i0=b.index('# área de proteção'); i1=b.index('# tamanhos mínimos')
new="""# área de proteção
pg("02 Logotipo","",T("02 · Logotipo","Área de proteção","Mantenha ao redor do logotipo um espaço livre equivalente à altura da letra T do nome (x). Nenhum texto, imagem ou elemento gráfico pode entrar nessa área.")+f'''<div class="cs"><div class="csb"><div class="lg" style="width:830px">{I("logo-flat-t","width:830px;display:block")}</div><span class="xm" style="left:0;top:0;width:75px;height:75px"><b>x</b></span><span class="xm" style="right:0;top:0;width:75px;height:75px"><b>x</b></span><span class="xm" style="left:0;bottom:0;width:75px;height:75px"><b>x</b></span><span class="xm" style="right:0;bottom:0;width:75px;height:75px"><b>x</b></span></div></div>''')
"""
b=b[:i0]+new+b[i1:]
e=e.replace('width:340px;height:220px','width:300px;height:194px').replace('logo-branco-t.png','logo-branco-sd-t.png')
e=e.replace('width:190px;height:338px','width:176px;height:312px')
e=e.replace('.fac{width:380px;height:250px','.fac{width:340px;height:230px').replace('.fac .band{position:absolute;left:0;right:0;top:0;height:86px','.fac .band{position:absolute;left:0;right:0;top:0;height:72px').replace('top:112px;display:grid','top:96px;display:grid').replace('.fac .win i{height:78px','.fac .win i{height:62px')
e=e.replace('<div class="tbl" style="gap:36px">','<div class="tbl" style="gap:30px">')
e=e.replace('<div class="band"><img src="assets/logo-neg-flat-t.png" style="width:150px">','<div class="band"><img src="assets/logo-neg-sd-t.png" style="width:140px">').replace('top:96px;display:grid','top:92px;display:grid').replace('.fac .win i{height:62px','.fac .win i{height:50px')
