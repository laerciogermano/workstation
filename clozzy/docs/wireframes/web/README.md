# Wireframes web (desktop)

**Por quê:** o web passou a ficar junto do mobile em [`../completo.html`](../completo.html), cada tela com telefone e navegador lado a lado.  
**Regra:** mesmas telas e funções do mobile, sem itens extras; só o layout muda no desktop.

[`completo.html`](completo.html) aqui apenas redireciona para a página única, já em **Ver → Web**.

## Layout web

- Menu: Random Call · Random Like · Shorts · Lives · Explorar · + · Direct · Conta (mesmo do mobile), no rail esquerdo; F17 com rail
- **Direct (F09, F11–F16 e F32–F46):** três colunas na mesma tela — menu · últimas conversas · mensagem
- **Random Call (F06–F08):** três colunas — menu · vídeos (um em cima do outro) · chat. No celular segue em tela inteira
- **Notificações (F20–F31):** menu lateral (sem item aceso) e conteúdo no centro
- **Assistente IA (F174–F180):** menu lateral (sem item aceso) e conteúdo no centro
- **Transferência (F181–F187):** menu lateral (sem item aceso) e conteúdo no centro
- Demais telas: só chrome + conteúdo centrado
- Sem sugestões, sem “Mais”, sem nav inventada

## Rollback

```bash
git checkout -- clozzy/docs/wireframes
```
