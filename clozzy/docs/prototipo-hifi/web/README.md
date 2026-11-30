# Clozzy — Protótipo de alta fidelidade (web)

**Por quê:** reúne o que é só do navegador; a visualização fica junto do mobile em [`../index.html?ver=web`](../index.html).  
**Importante:** 177 telas; menu lateral só nas telas que o wireframe marca (inclui ep04f01 Random Like e ep14f01–f03 Bate-papo); Direct em três colunas; Random Call em três colunas (menu · stage com remoto cheio e você em PiP arrastável · chat). Tema Invertido: item do menu selecionado (ex. Random Call) com fundo cinza (`--chip`), não preto. Em ep02f02–f04, **Stop** e **Denunciar** usam `sec` (fundo cinza, como **Pular**); **Stop** só vira Play (`data-call-stop`), sem mudar de tela (antes: ep19f01). EP02: menu lateral completo, com **Criar** (+) no fim da lista; na ep02f01 não há PiP nem barra de controles.  
**No fluxo:** [wireframes](../../wireframes/README.md) + identidade → **protótipo** → componentes → desenvolvimento.

`index.html` aqui apenas redireciona para a página única.

| Arquivo | O que é |
|---|---|
| `js/screens.js` | Telas novas ou alteradas e ajustes só da web |
| `js/frame.js` | Janela do navegador, menu lateral e lista do Direct |
| `web.css` | Layout desktop (tudo preso a `.win`) |

## Rollback

Ver [`../README.md`](../README.md).
