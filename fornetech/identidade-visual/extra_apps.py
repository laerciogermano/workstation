def tee(fill,stroke,logo,w,x,y,lw=None):
    return f'<div class="tee"><svg viewBox="0 0 200 200" width="190"><path d="M70 20 40 32 8 70l26 22 18-14v107h96V78l18 14 26-22-32-38-30-12q-30 20-60 0z" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/></svg>{I(logo,f"position:absolute;left:{x}px;top:{y}px;width:{w}px")}</div>'
pg('03 Aplicações',T('03 · Aplicações','Vestuário e uniformes','Blusas e camisetas usam o logotipo ou só o símbolo, sempre na versão que contrasta com o tecido. Aplicação chapada, em silk ou bordado.')+f'''<div class="ves">
<figure>{tee(NAVY,NAVY,"logo-branco-t",52,102,66)}<figcaption>Camiseta navy · logotipo branco no peito</figcaption></figure>
<figure>{tee("#fff","#C9CED8","simbolo-navy-t",26,106,64)}<figcaption>Camiseta branca · símbolo navy</figcaption></figure>
<figure>{tee(BLUE,BLUE,"logo-branco-t",52,102,66)}<figcaption>Camiseta azul · logotipo branco</figcaption></figure>
<figure>{tee(GRAY,"#C9CED8","simbolo-azul-t",26,106,64)}<figcaption>Camiseta cinza · símbolo azul</figcaption></figure></div>
<div class="caps"><div><b>Posição</b>Peito esquerdo, 8 a 9 cm de largura (logotipo) ou 4 cm (símbolo)</div><div><b>Costas</b>Logotipo centralizado, 22 cm, abaixo da gola</div><div><b>Técnica</b>Silk ou bordado em cor chapada, sem degradê no tecido</div></div>''')
def mug(bg,logo):
    return f'<div class="mug"><div class="mb" style="background:{bg};{"outline:1px solid #DCE1EA;" if bg=="#fff" else ""}">{I(logo,"width:84px")}</div><div class="mh" style="border-color:{bg if bg!="#fff" else "#DCE1EA"}"></div></div>'
pg('03 Aplicações',T('03 · Aplicações','Brindes e materiais')+f'''<div class="tbl" style="gap:34px;padding:34px 20px">
<figure>{mug(NAVY,"logo-branco-t")}<figcaption style="margin-top:18px">Caneca navy</figcaption></figure>
<figure>{mug("#fff","logo-t")}<figcaption style="margin-top:18px">Caneca branca</figcaption></figure>
<figure><div class="eco"><div class="hdl"></div><div class="bag">{I("logo-navy-t","width:92px")}</div></div><figcaption style="margin-top:18px">Ecobag · algodão cru</figcaption></figure>
<figure><div class="nb" style="background:{BLUE}">{I("simbolo-branco-t","width:46px")}<i></i></div><figcaption style="margin-top:18px">Caderno · capa azul</figcaption></figure></div>
<div class="caps"><div><b>Logotipo</b>Largura mínima de 5 cm em brindes; abaixo disso, só o símbolo</div><div><b>Cores</b>Navy, azul e branco chapados. Evite fundos fora da paleta</div><div><b>Fornecedores</b>Enviar prova de cor antes da produção</div></div>''')
pg('03 Aplicações',T('03 · Aplicações','LinkedIn')+f'''<div class="lin"><div class="card"><div class="lcov">{I("simbolo-branco-t","position:absolute;right:30px;bottom:-34px;width:210px;opacity:.12")}{I("logo-branco-t","position:absolute;left:30px;top:26px;width:130px")}<div class="tg">Produtos e soluções tecnológicas <em>B2B.</em></div></div><div class="pf"><div class="av2" style="background:{NAVY}">{I("simbolo-branco-t","width:34px")}</div><div><b>FORNETECH</b><span>Tecnologia e serviços para empresas · Brasil</span></div><i class="lb">Seguir</i></div></div>
<div class="card pst"><div class="ph"><div class="av3" style="background:{NAVY}">{I("simbolo-branco-t","width:20px")}</div><div><b>FORNETECH</b><span>Publicação · 2 h</span></div></div><p>Sua operação não pode parar. Veja como reduzimos o tempo de resposta dos nossos clientes.</p><div class="pimg" style="background:{NAVY};position:relative">{I("logo-branco-t","position:absolute;left:16px;top:14px;width:70px")}<div class="tx" style="left:16px;bottom:14px"><h3 style="font-size:14px">Rapidez que <em>sustenta</em> o negócio.</h3></div></div></div></div>
<div class="caps"><div><b>Capa da página</b>1128 × 191 px · símbolo e texto dentro da área central</div><div><b>Avatar</b>400 × 400 px · símbolo branco sobre navy</div><div><b>Publicação</b>1200 × 627 px · navy ou azul, uma palavra em destaque</div></div>''')
pg('03 Aplicações',T('03 · Aplicações','Site: estrutura das seções')+f'''<div class="site">
<div class="s1">{I("logo-t","width:84px")}<span>Soluções</span><span>Sobre</span><span>Clientes</span><span>Contato</span><b>Fale conosco</b></div>
<div class="s2"><h3>Fornecimento de produtos e soluções tecnológicas <em>B2B</em>.</h3><b>Conheça as soluções</b></div>
<div class="s3"><div><i></i><h4>Infraestrutura</h4><p>Servidores, redes e nuvem.</p></div><div><i></i><h4>Sistemas</h4><p>Software sob medida.</p></div><div><i></i><h4>Suporte</h4><p>Atendimento próximo.</p></div></div>
<div class="s4"><span>Vamos conversar sobre a sua operação?</span><b>Fale com um especialista</b></div>
<div class="s5">{I("logo-branco-t","width:70px")}<span>© FORNETECH · fornetech.com.br</span></div></div>
<div class="caps" style="margin-top:8px"><div><b>Topo</b>Fundo branco, botão primário</div><div><b>Hero</b>Fundo navy, título de 1 frase, uma palavra em ciano</div><div><b>Conteúdo</b>Cartões azul-gelo com ícone de traço</div><div><b>Rodapé</b>Navy, logotipo branco</div></div>''')
