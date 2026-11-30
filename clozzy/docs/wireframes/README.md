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
- **F** = número da tela dentro do épico, recomeça em F01 (`F01` no badge + nome); id único `ep01f01`
- Sem índice/TOC com links no topo do documento

Landing removida do wireframe.

## Ordem

`EP01` Conta → `EP02` Random Call → **`EP04` Detecção facial** (`#ep04-deteccao`, ids `ep04df01`–`ep04df04`) → **`EP03` Pessoas próximas** → **`EP05` Curtir** → Direct (ex-EP03 nos arquivos) → e os seguintes. Conta sem encerrar a chamada é RN-11 do EP02, não épico. EP05 = reação Curtir no match; Random Like (roleta, ids `ep04f*`) é outro produto. Detecção facial usa `ep04df*` para não colidir com Random Like. Nos arquivos, os ids antigos (`ep03f*` = Direct, `ep04f*` = Random Like, …) ainda não foram renomeados.

- **Publicar foto** (antes de Random Like): pubf01–f04. Os dois ficam antes de Perfil.
- **Feed (EP16):** ver + interações + **Publicar vídeo** ep16f02–f05 (separado da foto).

- **Menu:** Random Call · Random Like · Shorts · Lives · Explorar · + · Direct · Conta — Random Call e Random Like em primeiro; Shorts e Lives separados.
- **Entrada (EP01):** ao abrir o app, sessão UUID silenciosa e destino = **Random Call**. Hub Conta (UUID visível / foto / crachá / sair) só ao clicar em **Conta**. Antes: ep01f01 parecia splash de conta ao entrar.
- **Entrar com crachá (ep01f07):** login por QR do crachá ou código manual; vincula a sessão ao uuid.
- **Direct ≠ Random Call:** são coisas distintas, cada um com item próprio no menu; o Direct não tem aba random (F10 removida; numeração mantida).
- **Lives (EP33):** item próprio no menu; presença contínua (ex-MMTV) — grade, assistir, perfil do host, iniciar, no ar, fim. Separado de **Random Call (EP02)** (boas-vindas → permissão de câmera/microfone → chamada; pular / stop / denunciar; vídeo+msgs; stream efêmero).
- **Random Call:** ao entrar, a chamada já aparece montada (vídeo preto atrás do parceiro) com a caixa de câmera e microfone dentro do vídeo preto do parceiro (não é modal); **sem PiP da minha câmera** até liberar; **Continuar** entra na chamada (aí sim o PiP “você”). Sem tela de boas-vindas (ep02f01). Na web, o chat fica desabilitado (apagado, sem envio) enquanto a permissão não é liberada. No celular, o vídeo do parceiro cobre a tela inteira de ponta a ponta, sem menu; **header único** com ← + avatar + nome/`@handle` + seguir; barra (pular / stop / denunciar) e chat ficam por cima do vídeo, na parte de baixo (sai por ← ou stop); **você** = PiP lateral arrastável (só depois de liberar). Na web, três colunas: menu · stage (remoto full + PiP) · chat (perfil no header da coluna). Card da pessoa só com nome + `@handle` (sem cidade). Antes: perfil ficava no sheet inferior (mobile) / abaixo do título do chat (web), separado do ←; ep02f01 com PiP preto/vazio; antes disso boas-vindas e permissão em telas separadas (ep01f06, ep01f08, códigos repetidos do EP01).
- **Notificações (ep05f01–f12) na web:** menu lateral e notificações no centro.
- **Limitar por região (EP34):** detectar país · bloqueio · feed filtrado · config do criador · close/oferta.
- **Assistente IA (EP35):** ep35f01–f07 — início, conversa, tirar dúvidas, assistente pessoal, legenda, histórico e privacidade. Sem item no menu ainda (web: menu lateral, nada aceso).
- **Transferência (EP36):** ep36f01–f07 — entrada (perfil/Direct), valor, confirmar, pagar Pix, enviada, receber, extrato. Envia valor entre contas; **não** é presente/mimo. Sem item no menu (web: menu lateral, nada aceso).
- **Clozzy Link:** página de links (Linktree) — cadastrar, ordenar, compartilhar.

