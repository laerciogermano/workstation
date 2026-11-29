# Clozzy — Protótipo de alta fidelidade

**Por quê:** ver as telas do wireframe já na identidade final, no celular e no navegador, num só lugar.  
**Importante:** 173 telas, mesmos códigos do wireframe (EP01–EP34 + Publicar foto · F01–F173, sem F10; F188 no EP02); tema padrão preto.  
**No fluxo:** wireframes + identidade → **protótipo hi-fi** → componentes → desenvolvimento.

Abrir: [`index.html`](index.html) (direto no navegador). Link de uma tela: `index.html#F62`.  
Em **Ver**, escolha **Ambos**, **Mobile** ou **Web** (link direto: `?ver=web`; a escolha fica salva).

- Abertura, galeria por épico com filtro de persona, decisões e rastreabilidade (padrão do [v2](../prototipo-v2/README.md) e do [mobile](../prototipo-mobile/index.html)).
- Modo navegável: lista · telas · notas; celular e navegador andam juntos. `← →` telas, `⌫` voltar, `H` áreas clicáveis, `T` próximo tema, `F` tela cheia (só em Web), `Esc` fechar.
- Temas só na barra do topo (e no player): Preto, Meia-rosa, Branco, Branco preto, Branco preto rosa, Branco rosa borda, Branco cinza, Cinza e preto, Invertido, Pink, Roxo (`?tema=branco-rosa-borda`). Sem galeria “Temas para escolher” embaixo.
- **Branco preto:** botão preto; ícones do menu pretos; rosa (roxo no Studio) só no item selecionado. Antes: todos os ícones do menu em Pink Deep. Reverter: juntar `branco-preto` com `branco-preto-rosa` na regra `button:not(.mk) .i{color:var(--detail)}` em `styles.css`.
- **Branco rosa borda:** como Branco preto rosa, com botão branco + borda cinza + texto preto. Antes: sem este tema. Reverter: entrada `branco-rosa-borda` em `js/app.js` + bloco CSS em `styles.css`.
- **Invertido:** espelho do Preto (preto↔branco); Criar (`mk`) cinza + ícone preto; item do menu selecionado cinza (`--chip`) + texto/ícone preto. Antes: selecionado era preto + branco. Reverter: `button.on` → `background:#000;color:#fff` (e `.i` branco) no bloco `invertido` em `styles.css`.
- **Branco preto rosa:** texto dos botões pretos branco; rosa só nos ícones do menu (também no selecionado); Criar (`mk`) cinza + ícone rosa; selecionado preto + texto branco + ícone rosa. Antes: ícone selecionado branco. Reverter: `button.on .i` → `color:#fff` no bloco `branco-preto-rosa` em `styles.css`.
- **Cinza e preto:** cópia do Branco cinza com botões intercalados (principal preto, demais cinza; listas e cards alternam; hover inverte). Antes: sem este tema. Reverter: entrada `branco-cinza-preto` em `js/app.js` + seletores e bloco em `styles.css`.
- **Bate-papo:** cards com capa, última mensagem e participantes (todos os temas). Antes: linhas de lista. Reverter: `room` em `js/screens-a.js` + bloco `.rcard`.
- **Branco cinza:** botão idle cinza; selecionado e hover = preto + texto branco. Card `.peer` do Random Call: preto, Seguir branco, `@handle` em Pink Deep (texto). Antes: badge rosa com texto branco. Reverter: `.peer .handle` / `.handle.nm` no bloco `branco-cinza` em `styles.css`.
- Card do Random Call: só nome + `@handle` (sem cidade). Antes: `· Curitiba`. Reverter: segundo arg em `peerCard` em `js/ui.js`.
- Random Call web (`call3`): **Stop** e **Denunciar** em `sec` (fundo cinza, como **Pular**). Antes: `ghost` (borda). Mobile `call2` segue `ghost`. Reverter em `web/js/screens.js`.
- Random Call **Stop**: só alterna Stop ↔ Play (`data-call-stop`); não troca de tela. Antes: ia para F83. Reverter: `go('F83')` + toast em `call2`/`call3`.
- **Entrada (EP01):** F01 é sessão silenciosa, sem botão: segue sozinha para o Random Call (F06) quando se chega tocando; toque adianta. UUID aparece no hub Conta (F02). Antes: splash com UUID, **Começar** (→ F83) e **Ver minha conta**. Reverter: `def('F01'…)` e o card de F02 em `js/screens-a.js`, `.boot`/`.booting` em `styles.css`, `autoNext` em `js/app.js`, EP01 em `js/meta.js`.
- **Entrada do Random Call (EP02):** F01 segue sozinha para **F188**: a chamada já aparece montada (vídeo preto atrás do parceiro) com a caixa de câmera e microfone dentro do vídeo preto do parceiro (não é modal); **sem PiP “você”** até liberar (câmera ainda não aberta); **Continuar** vai para a chamada (F06), onde o PiP aparece. Na web, o chat da direita fica apagado até liberar. Sem tela de boas-vindas. Antes: F188 com PiP preto/vazio; antes disso F188 boas-vindas → F189 permissão. Reverter: `call2`/`call3` com PiP sempre; `def('F188'…)` e `permModal` em `js/screens-a.js`, `def('F188'…)` em `web/js/screens.js`, bloco `.perm` em `styles.css`, `.rvchat.dim` em `web/web.css`, EP02 e `RAIL` em `js/meta.js`.
- **Random Call (EP02):** remoto em altura máxima e **você** em PiP arrastável (web); no celular, o vídeo do parceiro cobre a tela inteira de ponta a ponta e barra + chat ficam por cima, na parte de baixo (F188, F06–F08; bloco `.phone:not(.win) .body.rvcall` em `styles.css`). Na web, controles sobre o vídeo. Antes: web com vídeos empilhados 50/50 e PiP fixo no mobile. Reverter: `call3` em `web/js/screens.js` + bloco `.rvcall` em `web/web.css`, `dragPip` em `js/app.js`, EP02 em `js/meta.js`.
- Base: [`../wireframes/completo.html`](../wireframes/completo.html) · [identidade final](../../marca/identidade-final/README.md).
- Fotos Pexels: **uso interno apenas** ([origem](../../marca/fotos-criadoras/README.md)).
- Cards do Explorar (F91/F93): placa só com **nome** e **@** (sem idade/categoria). Antes: `Nome, idade` + tag; reverter em `person` em `js/screens-b.js`.
- **Random Like** no menu (mobile + web), logo após Random Call → F17. Antes: só ícone ♡ no Explorar; reverter `TABS`/`MENU` + atalho em F91.
- **Random Call** no menu: ícone `shuffle` (setas cruzadas). Antes: `globe`. Reverter em `TABS` (`js/ui.js`) e `MENU` (`web/js/frame.js`).
- **Bate-papo** no menu web (já existia no mobile), após Criar → F51; RAIL F51–F53 = `Bate-papo`. Antes: só no mobile; F51 marcado como Direct. Reverter `MENU` + `RAIL` em `meta.js`.
- Removidas as abas **Todos / Online / Offline** do Direct (F09) e Explorar (F91). Antes: `presenceTabs()` + filtro `data-show`. Reverter em `screens-a/b.js`, `ui.js`, `app.js`, `styles.css`.
- F91 Explorar: **barra pesquisar** no centro superior (abre F92). Antes: só ícone Q no `brandTop`; reverter em `def('F91')` em `js/screens-b.js` + wireframe `#ep20-f91`.
- **Filtro por épico:** no topo, clicar num épico mostra só ele; clicar em outros soma, clicar de novo tira, **Todos** limpa. Vale para galeria, lista do player, setas e rastreio (`?ep=EP02,EP15`; a escolha fica salva). Antes: o clique só rolava até o épico. Reverter: `picked` / `pickEp` em `js/app.js` + `#nav` em `styles.css`.
- **Épicos acumulam:** cada tela mostra o próprio épico e os anteriores, na ordem do wireframe; menus, atalhos e ícones de épicos posteriores somem (celular e web). Menu: EP01 **Conta**; EP02 + Random Call; EP03 + Direct; EP14 + Bate-papo; Publicar foto + Criar; EP04 + Random Like; EP19 + Shorts; EP20 + Explorar; EP33 + Lives. Navegando por toque, o menu não encolhe ao voltar a uma tela de épico anterior; lista, setas e galeria mostram a tela no épico dela. Conteúdo de épico posterior fica sem link e o botão que conclui a ação avisa onde continua. Exceção: F01 abre o Random Call (F188). Antes: cada tela só com o próprio épico (antes disso, menu completo em todas). Reverter: `js/epic.js` e `level` em `js/app.js`.

| Arquivo | O que é |
|---|---|
| `js/epic.js` | Regras do que cada tela mostra conforme o épico (acumulativo) |
| `js/meta.js` | Épicos, códigos, nomes, personas e telas com menu na web (extraídos do wireframe) |
| `js/ui.js` | Componentes |
| `js/screens-a.js` · `b` · `c` | Telas F01–F53 · F54–F101 · F102–F158 |
| `js/screens-d.js` | F159–F173 e ajustes do wireframe atual (só mobile) |
| [`web/`](web/README.md) | Telas, moldura e estilo do navegador |
| `js/sets.js` · `js/views.js` | Dois conjuntos de telas na mesma página e o seletor **Ver** |
| `views.css` | Layout de cada visualização |
| `js/app.js` · `styles.css` | Galeria, player e tokens |

## Rollback

```bash
rm -rf clozzy/docs/prototipo-hifi
```
