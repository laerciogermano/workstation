# Gera as variações de logo (PNG transparente) a partir de ../identidade-visual/assets
from PIL import Image, ImageDraw
import numpy as np, os
SRC='../identidade-visual/assets/'; OUT='assets/'
NAVY,BLUE,CYAN,DEEP,ICE=(6,24,49),(0,87,242),(16,174,251),(0,25,87),(234,242,255)
def L(n): return Image.open(SRC+n+'.png').convert('RGBA')
def tint(im,rgb):
    a=im.getchannel('A'); o=Image.new('RGBA',im.size,rgb+(255,)); o.putalpha(a); return o
def crop(im,x0,x1): return im.crop((x0,0,x1,im.height))
def trim(im): return im.crop(im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox())
def save(im,n): trim(im).save(OUT+n+'.png')
def stack(sym,word,gap=110,symh=None):
    h=symh or sym.height; s=sym.resize((round(sym.width*h/sym.height),h),Image.LANCZOS)
    W=max(s.width,word.width); c=Image.new('RGBA',(W,h+gap+word.height),(0,0,0,0))
    c.alpha_composite(s,((W-s.width)//2,0)); c.alpha_composite(word,((W-word.width)//2,h+gap)); return c
def hnegativo():
    full=L('logo-branco-t'); c=full.copy(); t=tint(crop(L('logo-branco-t'),1396,1990),CYAN)
    c.paste((0,0,0,0),(1396,0,1990,354)); c.alpha_composite(t,(1396,0)); return c
# símbolo
sy={'color':L('simbolo-t'),'navy':L('simbolo-navy-t'),'branco':L('simbolo-branco-t'),'azul':L('simbolo-azul-t')}
# wordmark
wm={'color':crop(L('logo-t'),593,1990),'navy':crop(L('logo-navy-t'),593,1990),'branco':crop(L('logo-branco-t'),593,1990),'azul':crop(L('logo-azul-t'),593,1990)}
wm['negativo']=crop(hnegativo(),593,1990)
hz={'color':L('logo-t'),'navy':L('logo-navy-t'),'branco':L('logo-branco-t'),'azul':L('logo-azul-t'),'negativo':hnegativo()}
symneg=sy['branco']
for k,v in sy.items(): save(v,f'simbolo-{k}')
for k,v in wm.items(): save(v,f'nome-{k}')
for k,v in hz.items(): save(v,f'horizontal-{k}')
for k in wm:
    save(stack(symneg if k=='negativo' else sy[k],wm[k],symh=600),f'vertical-{k}')
# selo compacto: símbolo | filete | nome empilhado em duas linhas não existe no original -> não inventar
# ícones / avatares
def icon(bg,sym,size=1024,r=0.225,circle=False,pad=0.30):
    c=Image.new('RGBA',(size,size),(0,0,0,0)); m=Image.new('L',(size*4,size*4),0); d=ImageDraw.Draw(m)
    if circle: d.ellipse((0,0,size*4-1,size*4-1),fill=255)
    else: d.rounded_rectangle((0,0,size*4-1,size*4-1),radius=int(size*4*r),fill=255)
    m=m.resize((size,size),Image.LANCZOS); b=Image.new('RGBA',(size,size),bg+(255,)); b.putalpha(m)
    s=trim(sym); w=int(size*(1-2*pad)); s=s.resize((w,round(s.height*w/s.width)),Image.LANCZOS)
    b.alpha_composite(s,((size-s.width)//2,(size-s.height)//2)); return b
fundos={'navy':(NAVY,symneg),'azul':(BLUE,symneg),'branco':((255,255,255),sy['color']),'gelo':(ICE,sy['color'])}
for k,(bg,s) in fundos.items():
    icon(bg,s).save(OUT+f'icone-app-{k}.png')
    icon(bg,s,circle=True,pad=0.27).save(OUT+f'avatar-redondo-{k}.png')
ic=icon(NAVY,symneg)
for px in (16,32,48,180,512): ic.resize((px,px),Image.LANCZOS).save(OUT+f'favicon-{px}.png')
print(sorted(os.listdir(OUT)))
