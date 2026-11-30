# Wireframes web (desktop)

**Por quê:** o web passou a ficar junto do mobile em [`../completo.html`](../completo.html), cada tela com telefone e navegador lado a lado.  
**Regra:** mesmas telas e funções do mobile, sem itens extras; só o layout muda no desktop.

[`completo.html`](completo.html) aqui apenas redireciona para a página única, já em **Ver → Web**.

## Layout web

- Menu: Random Call · Random Like · Shorts · Lives · Explorar · + · Direct · Conta (mesmo do mobile), no rail esquerdo; ep04f01 com rail
- **Direct (ep03f01, ep03f02–f07 e ep06f01–f03, ep07f01–f03, ep08f01–f02, ep09f01, ep10f01, ep11f01–f05):** três colunas na mesma tela — menu · últimas conversas · mensagem
- **Random Call (ep02f02–f04):** três colunas — menu · vídeos (um em cima do outro) · chat. No celular segue em tela inteira
- **Notificações (ep05f01–f12):** menu lateral (sem item aceso) e conteúdo no centro
- **Assistente IA (ep35f01–f07):** menu lateral (sem item aceso) e conteúdo no centro
- **Transferência (ep36f01–f07):** menu lateral (sem item aceso) e conteúdo no centro
- Demais telas: só chrome + conteúdo centrado
- Sem sugestões, sem “Mais”, sem nav inventada

## Rollback

```bash
git checkout -- clozzy/docs/wireframes
```
