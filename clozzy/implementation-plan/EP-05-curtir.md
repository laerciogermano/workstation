# Implementation plan — EP05 Curtir

- Objetivo: na Random Call, o usuário curte o par; o par vê a reação; curtida mútua gera aviso.
- Base: EP02 Random Call (`MatchRegistry`, `RandomCallGateway`, `RandomCallScreen`).
- Fora: Random Like (roleta de foto) · Seguir (EP15) · Direct · emoji · áudio · contagem global de curtidas.
- Lado: web + API Socket.IO. Sem tabela nova no PostgreSQL.

## Contexto

- O Clozzy é uma rede social.
- O Random Call (EP02) une dois participantes em vídeo ao vivo.
- Hoje a chamada tem pular, parar, denunciar e chat; não há curtida.
- Este épico adiciona a reação Curtir no match ativo.

## Objetivo

- Permitir um toque de Curtir por participante por `matchId`.
- Avisar o par em tempo real quando alguém curte.
- Se os dois curtem o mesmo match, emitir aviso mútuo sem encerrar a chamada.
- Guardar o estado só na memória do match ativo.

## Escopo

- Entrada: match ativo (`matchId`) e JWT da sessão.
- Saída: eventos Socket `call.like` · `call.liked` · `call.mutual_like`.
- UI: botão coração na chamada; animação local; toast/overlay no mútuo.
- Fora: persistência pós-`match.ended` · notificação push · ranking.

## Decisão

- Transporte: Socket.IO no gateway do EP02 (não REST).
- Motivo do socket: a reação precisa do par online no mesmo match.
- Estado: `likedBy: Set<accountId>` no `Match` em memória.
- Um curtida por conta por match; segundo toque = ack `already_liked` (idempotente).
- Mútuo: quando `|likedBy| === 2`, emitir `call.mutual_like` uma vez.
- A chamada não encerra no Curtir nem no mútuo.
- Flag: `CALL_LIKE_ENABLED=true|false`.

```mermaid
flowchart LR
  A[Web A] -->|call.like| API[RandomCallGateway]
  API -->|call.liked| B[Web B]
  B -->|call.like| API
  API -->|call.mutual_like| A
  API -->|call.mutual_like| B
```

## Requisitos funcionais

- **RF-01** Com match ativo e flag ligada, mostre o botão Curtir.
- **RF-02** No toque, emita `call.like` com `{ matchId }`.
- **RF-03** Se o emissor está no match, registre a curtida e envie `call.liked` ao par.
- **RF-04** Se o par já curtiu, emita `call.mutual_like` aos dois uma vez.
- **RF-05** Curtir não chama `match.ended` e não altera vídeo, áudio nem chat.
- **RF-06** Sem match ativo ou `matchId` errado → ack `not_in_call`.
- **RF-07** Flag desligada → ack `random_call_disabled` (ou `like_disabled`); botão oculto na web.
- **RF-08** Ao `match.ended`, limpe o estado de curtida com o match.

## Requisitos não funcionais

- **RNF-01** Latência socket (emit → peer) ≤ 200 ms p95 no lab local.
- **RNF-02** Sem escrita em PostgreSQL neste épico.
- **RNF-03** Rate limit: ≤ 5 `call.like` / 10 s por conta (anti-spam de retry).
- **RNF-04** Não logue PII além de `accountId` e `matchId` já usados no EP02.

## Contrato

- Cliente → servidor: `call.like` `{ matchId: string }` + ack.
- Servidor → par: `call.liked` `{ matchId, fromPublicId }`.
- Servidor → ambos: `call.mutual_like` `{ matchId }` (só na transição 1→2).
- Ack: `{ }` ok · `not_in_call` · `already_liked` · `rate_limited` · `like_disabled`.
- `fromPublicId` = `publicId` do EP01/EP02; não envie `accountId` interno ao peer.
- `match.found` traz `likeEnabled: true` com a flag ligada. Sem o campo, a web não mostra o botão.

## Ordem de execução

- 1 · Estender `Match` / registry com `likedBy` + teste unitário.
- 2 · `call.like` no gateway (TDD) + eventos tipados em `events.ts`.
- 3 · Web: botão + listener + animação + estado local.
- 4 · BDD e2e API (dois sockets) + Playwright overlay mútuo.
- 5 · Flag `CALL_LIKE_ENABLED` no `.env.example`.

## BDDs

- Dado match ativo
  - Quando A emite `call.like`
  - Então B recebe `call.liked` e A não recebe mútuo
- Dado A já curtiu
  - Quando B emite `call.like`
  - Então A e B recebem `call.mutual_like` uma vez
- Dado A já curtiu
  - Quando A emite `call.like` de novo
  - Então ack `already_liked` e nenhum evento extra
- Dado sem match
  - Quando o cliente emite `call.like`
  - Então ack `not_in_call`
- Dado `CALL_LIKE_ENABLED=false`
  - Quando a chamada abre
  - Então o botão Curtir não aparece

## Como utilizar

```ts
socket.emit('call.like', { matchId }, (ack) => {
  // ack.code?: already_liked | not_in_call | rate_limited | like_disabled
})

socket.on('call.liked', ({ matchId, fromPublicId }) => {
  // animação de coração no peer
})

socket.on('call.mutual_like', ({ matchId }) => {
  // overlay "Vocês se curtiram"
})
```

## Componentes

- `MatchRegistry` — guarda `likedBy` no match.
- `RandomCallGateway` — valida, registra, emite.
- `LikeButton` / trecho em `RandomCallScreen` — UI e listeners.
- Sem módulo Nest novo; sem entidade TypeORM.

## Árvore de arquivos

```text
clozzy/src/api/src/random-call/
├── match-registry.ts          ~
├── match-registry.spec.ts     ~
├── events.ts                  ~
├── random-call.gateway.ts     ~
└── random-call.gateway.spec.ts ~/+
clozzy/src/api/test/bdd/
└── ep-05-curtir.e2e-spec.ts   +
clozzy/src/web/src/features/random-call/
├── LikeButton.tsx             +
├── LikeButton.test.tsx        +
├── useCallLike.ts             +
├── useCallLike.test.ts        +
└── RandomCallScreen.tsx       ~
clozzy/src/web/e2e/
└── ep-05-curtir.spec.ts       +
.env.example                   ~  # CALL_LIKE_ENABLED
```

## Riscos

- Duplo clique → idempotência `already_liked`.
- Evento após `match.ended` → ignore se match sumiu.
- Confusão com Random Like (roleta) → nome de épico "Curtir"; menu Random Like fica fora.
- Vazamento de `accountId` → só `fromPublicId` no `call.liked`.
- Pronto quando: BDDs verdes e flag documentada.

## Rollback

- Desligar: `CALL_LIKE_ENABLED=false` (API + web).
- Remover o plano: apagar este arquivo e a linha no índice.
- Remover o épico do documento: apagar `ep05-*.html` e a entrada `EP05` em `_build.mjs`.
