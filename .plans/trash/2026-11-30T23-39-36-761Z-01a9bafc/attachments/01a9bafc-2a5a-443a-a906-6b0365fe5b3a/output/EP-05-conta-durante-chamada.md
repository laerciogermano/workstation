# Implementation plan — EP05 Conta durante a chamada

- Objetivo: ao abrir Conta no Random Call, manter vídeo e chat ativos.
- Base: EP02 Random Call (`useRandomCall`, `AppShell`, rotas `/conta*`).
- Fora: Direct, gravação, histórico de chat, PiP do SO, multi-aba de chamada.
- Lado: só web. A API do EP02 não muda.

## Contexto

- O Clozzy é uma rede social.
- O Random Call (EP02) monta socket, WebRTC e chat na rota `/`.
- Hoje, `AppShell` troca a árvore ao ir para `/conta*`.
- Isso desmonta `RandomCallScreen` e o `mount()` fecha sinalização, peer e chat.

## Objetivo

- Abrir Conta sem encerrar a chamada em andamento.
- Manter vídeo remoto, PiP local, áudio e chat DataChannel vivos.
- Voltar ao Random Call sem novo `queue.join` se o match ainda existe.
- Encerrar só com stop, skip, denúncia, saída do par ou fim da sessão de conta.

## Escopo

- Entrada: navegação `/` → `/conta` e sub-rotas (`/conta/foto`, `/conta/nome`, …) com chamada ativa.
- Saída: host de chamada montado acima das rotas de conta; UI de conta sobreposta.
- Estados: `callAliveUnderAccount` · chamada full na `/` · chamada encerrada.
- Fora: mudar contratos Socket.IO; persistir chat no banco; PiP nativo do SO.

## Decisão

- Host: subir `CallHost` (ou equivalente) para `AppShell` / layout autenticado.
- Motivo do host: o `useEffect` de `mount()` não roda cleanup ao trocar só a UI de conta.
- Conta: renderizar rotas `/conta*` como camada sobre o stage da chamada (overlay / painel).
- Motivo do overlay: a URL muda; o host da mídia permanece montado.
- Mini indicador: com Conta aberta e match ativo, mostre PiP remoto ou badge “em chamada” com volta à `/`.
- Motivo do indicador: o usuário vê que a chamada segue.
- Cleanup: só `stop` / `skip` / `onEnded` / unmount real do host (logout, desativar, excluir) fecha socket e tracks.
- Navegação Conta → `/`: restaure a tela full sem `getUserMedia` novo se o stream ainda existe.
- API: sem endpoint novo. Sem evento Socket novo.

```mermaid
flowchart LR
  Shell[AppShell] --> Host[CallHost]
  Host --> CallUI[RandomCall UI]
  Host --> Acct[Conta overlay]
  Host --> Sig[Socket.IO]
  Host --> Peer[RTCPeerConnection]
  Host --> Chat[DataChannel chat]
```

## Requisitos funcionais

- **RF-01** Com chamada em `waiting` ou `matched`, ao ir para `/conta*`, não feche socket, peer nem chat.
- **RF-02** Com Conta aberta e match ativo, áudio e vídeo do par continuam.
- **RF-03** Mensagens do chat chegadas com Conta aberta permanecem no estado ao voltar à `/`.
- **RF-04** Voltar à `/` restaura a UI full sem novo `queue.join` se o match ainda existe.
- **RF-05** `stop`, `skip`, denúncia com fim de match, `match.ended` e saída do peer encerram a chamada também com Conta aberta.
- **RF-06** Sem chamada ativa, Conta comporta-se como no EP01 (sem host de mídia).
- **RF-07** Logout / desativar / excluir conta desmonta o host e encerra a chamada.

## Requisitos não funcionais

- **RNF-01** Tracks de `getUserMedia` não param só por navegação para Conta.
- **RNF-02** Latência de ida Conta → restauração da UI full ≤ 100 ms no lab (sem rejoin).
- **RNF-03** Sem vazamento: um host de chamada por aba; sem segundo `createSignaling` paralelo.
- **RNF-04** Acessibilidade: Conta overlay com foco e `Esc` / voltar restaura a chamada.
- **RNF-05** Testes unitários cobrem “navigate `/conta` não chama `signaling.close`”.

## Ordem de execução

- 1 · Extrair estado da chamada para `CallHost` / provider · aceite: unmount da tela Conta não fecha o host.
- 2 · `AppShell`: Conta como overlay com host vivo · aceite: RF-01 e RF-02.
- 3 · Indicador / mini PiP na Conta · aceite: usuário volta à `/` com um toque.
- 4 · Ligar stop/skip/ended com Conta aberta · aceite: RF-05.
- 5 · Testes unitários + Playwright · aceite: BDDs abaixo verdes.

## BDDs

- Dado match ativo na `/`
  - Quando abro Conta
  - Então socket e peer seguem conectados e o áudio não corta
- Dado Conta aberta sobre match ativo
  - Quando o par envia chat
  - Então a mensagem aparece ao voltar à chamada
- Dado Conta aberta sobre match ativo
  - Quando volto à `/`
  - Então a UI full reaparece sem novo `queue.join`
- Dado Conta aberta sobre match ativo
  - Quando toco stop (ou o par encerra)
  - Então a chamada termina e o host libera mídia
- Dado sem chamada
  - Quando abro Conta
  - Então o fluxo EP01 segue sem host de mídia

## Como utilizar

```ts
// AppShell: host acima das rotas de conta
<CallHost>
  {pathname.startsWith('/conta') ? <AccountOverlay /> : <RandomCallScreen />}
</CallHost>
```

```ts
// teste: navegar para conta não fecha sinalização
await user.click(settings)
expect(signaling.close).not.toHaveBeenCalled()
expect(peer.connectionState).not.toBe('closed')
```

## Componentes

- `CallHost` — segura `useRandomCall` / machine acima da troca de rota.
- `AccountOverlay` — UI EP01 de conta sobre a chamada.
- `CallMiniBadge` (opcional) — atalho visual “em chamada” → `/`.
- Sem módulo Nest novo.

## Árvore de arquivos

```text
clozzy/src/web/src/
├── app/AppShell.tsx                         ~
├── app/routes.tsx                           ~
├── features/random-call/CallHost.tsx        +
├── features/random-call/CallHost.test.tsx   +
├── features/random-call/CallMiniBadge.tsx   +
├── features/random-call/RandomCallScreen.tsx ~
├── features/random-call/useRandomCall.ts    ~
└── e2e/ep-05-conta-durante-chamada.spec.ts  +
```

## Riscos

- Desmontar `RandomCallScreen` sem host → cleanup atual encerra tudo; o host é obrigatório.
- Duas instâncias de `createSignaling` → um host por aba; teste de RNF-03.
- Conta cobre o vídeo e o usuário esquece a chamada → badge / mini PiP.
- Logout com chamada viva → RF-07 encerra de propósito.
- Pronto quando: BDDs verdes no Vitest + Playwright; sem `signaling.close` só por `/conta`.

## Rollback

- Desligar: `CALL_PERSIST_UNDER_ACCOUNT=false` e voltar `AppShell` a trocar a árvore (comportamento EP02).
- Remover o plano: apagar este arquivo e a linha no índice.
- Remover o épico do documento: apagar `ep05-*.html` e a entrada `EP05` em `_build.mjs`.
