# Clozzy — Protótipo de alta fidelidade (web)

**Por quê:** reúne o que é só do navegador; a visualização fica junto do mobile em [`../index.html?ver=web`](../index.html).  
**Importante:** 172 telas; menu lateral só nas telas que o wireframe marca (inclui F17 Random Like e F51–F53 Bate-papo); Direct em três colunas; Random Call em três colunas (menu · vídeos empilhados · chat). Tema Invertido: item do menu selecionado (ex. Random Call) com fundo cinza (`--chip`), não preto. Em F06–F08, **Stop** e **Denunciar** usam `sec` (fundo cinza, como **Pular**); **Stop** só vira Play (`data-call-stop`), sem mudar de tela (antes: F83).  
**No fluxo:** [wireframes](../../wireframes/README.md) + identidade → **protótipo** → componentes → desenvolvimento.

`index.html` aqui apenas redireciona para a página única.

| Arquivo | O que é |
|---|---|
| `js/screens.js` | Telas novas ou alteradas e ajustes só da web |
| `js/frame.js` | Janela do navegador, menu lateral e lista do Direct |
| `web.css` | Layout desktop (tudo preso a `.win`) |

## Rollback

Ver [`../README.md`](../README.md).
