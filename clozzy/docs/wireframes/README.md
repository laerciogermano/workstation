# Clozzy — Wireframes

**Por quê:** estrutura visual das telas antes de componentes e protótipo.  
**Fonte:** [visão](../../README.md) · [telas](../screens.md).

| Arquivo | Papel |
|---------|--------|
| [`completo.html`](completo.html) | **Mobile + web** lado a lado em cada tela · por **feature** · filtro por persona |
| [`web/`](web/README.md) | Regras do layout web (a página antiga redireciona) |
| [`index.html`](index.html) | Índice das features |

## Uso

Em **Ver**, escolha **Ambos**, **Mobile** ou **Web** (link direto: `completo.html?ver=web`; a escolha fica salva no navegador).  
Marque personas (Viewer, Assinante, Flertador, Influencer, Vendedor, Agente, Afiliado, Comum) para mostrar só as telas daquelas personas.

## Rollback

```bash
git checkout -- clozzy/docs/wireframes clozzy/docs/README.md
```

## Numeração

- **EP** = prefixo no título da seção (`EP01 · …`)
- **F** = prefixo no título da tela (`F01` no badge + nome)
- Sem índice/TOC com links no topo do documento

Landing removida do wireframe.

## Ordem

`EP01` Conta → `EP02` → `EP03` → `EP05` … `EP10` → `EP12` → `EP13` → **`EP11` Mensagem temporária** → `EP14` Bate-papo → **Publicar foto** → `EP04` Random Like → `EP15` Perfil → … → `EP34` Limitar por região → `EP35` Assistente IA → `EP36` Transferência (códigos mantidos). Contagens: **36 EP + Publicar foto · 188 F**.

- **Publicar foto** (antes de Random Like): F63–F66. Os dois ficam antes de Perfil.
- **Feed (EP16):** ver + interações + **Publicar vídeo** F170–F173 (separado da foto).

- **Menu:** Random Call · Random Like · Shorts · Lives · Explorar · + · Direct · Conta — Random Call e Random Like em primeiro; Shorts e Lives separados.
- **Entrada (EP01):** ao abrir o app, sessão UUID silenciosa e destino = **Random Call**. Hub Conta (UUID visível / foto / crachá / sair) só ao clicar em **Conta**. Antes: F01 parecia splash de conta ao entrar.
- **Direct ≠ Random Call:** são coisas distintas, cada um com item próprio no menu; o Direct não tem aba random (F10 removida; numeração mantida).
- **Lives (EP33):** item próprio no menu; presença contínua (ex-MMTV) — grade, assistir, perfil do host, iniciar, no ar, fim. Separado de **Random Call (EP02)** (boas-vindas → permissão de câmera/microfone → chamada; pular / stop / denunciar; vídeo+msgs; stream efêmero).
- **Random Call:** antes do vídeo, há uma tela curta de boas-vindas explicando a dinâmica e outra para liberar câmera + microfone. Depois disso, no celular fica tela inteira sem menu, com a barra de texto por último (sai por ← ou stop); remoto em altura máxima; **você** = PiP lateral arrastável. Na web, três colunas: menu · stage (remoto full + PiP) · chat. Card da pessoa só com nome + `@handle` (sem cidade). Antes: vídeos empilhados 50/50 e card com cidade.
- **Notificações (F20–F31) na web:** menu lateral e notificações no centro.
- **Limitar por região (EP34):** detectar país · bloqueio · feed filtrado · config do criador · close/oferta.
- **Assistente IA (EP35):** F174–F180 — início, conversa, tirar dúvidas, assistente pessoal, legenda, histórico e privacidade. Sem item no menu ainda (web: menu lateral, nada aceso).
- **Transferência (EP36):** F181–F187 — entrada (perfil/Direct), valor, confirmar, pagar Pix, enviada, receber, extrato. Envia valor entre contas; **não** é presente/mimo. Sem item no menu (web: menu lateral, nada aceso).
- **Clozzy Link:** página de links (Linktree) — cadastrar, ordenar, compartilhar.

