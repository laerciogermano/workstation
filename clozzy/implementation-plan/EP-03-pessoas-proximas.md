# Implementation plan — EP03 Pessoas próximas

- **Por quê:** parear em vídeo com quem está perto, sem lista de perfis.
- **Base:** [EP01](EP-01-conta-simplificada.md) (sessão) · [EP02](EP-02-random-call.md) (WebRTC, Socket.IO, fila, denúncia, TURN).
- **Documento único:** filtro EP03 em [`clozzy-documento-tecnico.html`](../docs/documento-tecnico/clozzy-documento-tecnico.html).
- **Fora:** mapa de perfis · busca por nome · histórico de pares · SFU · Redis (só com 2+ instâncias).

## Decisão

- Reuse a chamada do EP02: sinalização, mídia P2P, chat DataChannel, pular, stop e denúncia.
- Troque só o critério de pareamento: distância geodésica no lugar da UF por IP.
- Obtenha lat/lng no cliente com `navigator.geolocation` (precisão alta).
- Envie lat/lng no `queue.join` do modo `nearby`.
- Guarde lat/lng só na memória do processo, no `Waiter` da fila.
- Não grave lat/lng no PostgreSQL neste épico.
- Calcule distância com Haversine em metros.
- Prefira o candidato mais perto dentro do raio ativo.
- Amplie o raio se a espera passar os limiares.
- Mantenha exclusão por denúncia e anti-repetição do EP02.
- Não use UF por IP neste modo.

## Algoritmo

- Fila FIFO `Map<accountId, Waiter>` com `lat`, `lng`, `since`, `excluded`.
- `SCAN_LIMIT`: 50 candidatos mais antigos.
- Raios: 5 km → 25 km → 100 km → sem limite.
- Limiares de espera: 0 s · 3 s · 8 s · 15 s.
- `pick`: ignore self e `excluded`; ignore par recente se `waited < 10_000`; escolha o menor Haversine dentro do raio de `waited`; se ninguém no raio, retorne `undefined`.
- `join` / `tick` / `leave`: mesma disciplina do EP02 (sem `await` entre `pick` e `delete`).
- Conta em duas abas: a conexão nova derruba a antiga.

## Contrato

- Handshake: igual ao EP02 (`auth.token` JWT).
- `queue.join` (modo nearby) envia `{ mode: "nearby", lat, lng }`.
- Rejeite `queue.join` nearby sem lat/lng válidos (`ack` com erro).
- Faixa válida: lat ∈ [-90, 90] · lng ∈ [-180, 180] · números finitos.
- `match.found` acrescenta `distanceM` (inteiro, metros) no payload do peer.
- `distanceM` sai em passos de 100 m. `0` = a menos de 100 m. O algoritmo usa a distância exata.
- Posição nova de quem espera: `queue.join` nearby com `refresh: true`. A espera continua contando. Se o par já se formou, nada muda.
- Flag desligada: ack `nearby_disabled`. A web esconde a entrada.
- Demais eventos (`signal`, `call.*`, `match.ended`, denúncia REST): iguais ao EP02.
- Modo global do EP02 continua com `queue.join` sem `mode` ou `mode: "random"`.

## Front

- Peça permissão de localização ao entrar no modo Pessoas próximas.
- Sem permissão: mostre como liberar; não chame `queue.join`.
- Atualize lat/lng a cada 60 s enquanto estiver na fila (`watchPosition` ou poll).
- Reuse `RandomCallScreen` / `useRandomCall` com flag `mode: "nearby"`.
- Mostre distância aproximada no cabeçalho do par (ex.: “1,2 km”).
- Não desenhe mapa neste épico.

## Back

- Estenda `Waiter` e `MatchmakingService` com ramo `nearby` (ou serviço irmão puro).
- Mantenha gateway, registry, ICE e reports do EP02.
- Feature flag: `NEARBY_CALL_ENABLED=true|false`.
- Métricas de log: tempo de fila, raio do match, `distanceM`.

## Árvore de arquivos

- `+ api/src/random-call/geo.ts` — Haversine e raios.
- `+ api/src/random-call/geo.spec.ts`
- `~ api/src/random-call/matchmaking.service.ts` — ramo nearby.
- `~ api/src/random-call/matchmaking.service.spec.ts`
- `~ api/src/random-call/random-call.gateway.ts` — valida lat/lng; `distanceM` no `match.found`.
- `+ api/test/bdd/ep-03.e2e-spec.ts`
- `~ web/src/features/random-call/useRandomCall.ts` — modo nearby + geolocation.
- `~ web/src/features/random-call/RandomCallScreen.tsx` — entrada do modo.
- `+ web/src/features/random-call/useGeolocation.ts`
- `+ web/e2e/ep-03-pessoas-proximas.spec.ts`
- `~ .env.example` — `NEARBY_CALL_ENABLED`

## Ordem de execução

- 1 — `geo.ts` + testes Haversine e raios.
- 2 — `MatchmakingService` nearby (TDD, relógio injetado).
- 3 — Gateway: validação lat/lng e `distanceM`.
- 4 — Web: geolocation + modo nearby na tela de chamada.
- 5 — BDDs e2e API + Playwright.
- 6 — Homologação com flag ligada; medir tempo de fila e distância média.

## BDD

- Dois na fila a 800 m → pareiam; `distanceM` ≈ 800 (± tolerância de arredondamento).
- Dois a 40 km com espera menor que 3 s → não pareiam no raio de 5/25 km.
- Após 8 s sem par perto → raio 100 km permite o match.
- Sem permissão de localização → cliente não envia `queue.join`.
- `queue.join` nearby sem lat → ack de erro; não entra na fila.
- Denúncia e anti-repetição do EP02 continuam válidas no modo nearby.
- Modo `random` (EP02) não exige lat/lng.

## Como utilizar

- API: `NEARBY_CALL_ENABLED=true` no `.env`.
- Cliente: `useRandomCall({ mode: "nearby" })` após geolocation ok.
- Join: `socket.emit("queue.join", { mode: "nearby", lat, lng }, ack)`.
- Match: ler `peer` e `distanceM` em `match.found`.

## Riscos

- Permissão de GPS negada → fila vazia no modo nearby; mostre fallback claro.
- GPS impreciso em indoor → aceite erro de dezenas de metros; não exiba metros exatos abaixo de 100 m (“perto”).
- Pouca gente perto → raios ampliam; meça abandono na espera.
- Vazamento de posição → lat/lng só na memória; nunca em log completo nem no banco neste épico.
- API reinicia → fila some; cliente reconecta e reenvia lat/lng.

## Rollback

- `NEARBY_CALL_ENABLED=false` — API recusa modo nearby; web esconde a entrada.
- Remover o plano: apagar este arquivo e a linha no [índice](README.md).
