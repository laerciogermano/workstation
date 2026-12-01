# Clozzy — API (EP01 · EP02 · EP03 · EP05)

REST `/v1` em NestJS 12 (ESM), TypeORM 1 e PostgreSQL 18. Como rodar: [`../README.md`](../README.md).

## Rotas

| Rota | F | Exige | Sucesso | Erros |
|------|---|-------|---------|-------|
| `POST /v1/sessions` | 01 · 08 | — | 200 `SessionResponse` | 400 · 403 · 429 |
| `GET /v1/me` | 02 · 06 | sessão | 200 `Account` | 401 |
| `PATCH /v1/me` | 02 · 04 | sessão | 200 `Account` | 400 · 401 |
| `POST /v1/me/avatar` | 03 | sessão | 200 `Account` | 400 · 401 · 413 · 415 |
| `DELETE /v1/me/avatar` | 03 | sessão | 200 `Account` | 401 |
| `GET /v1/me/badge` | 06 | sessão | 200 `{ code }` | 401 |
| `POST /v1/sessions/badge` | 07 | — | 200 `SessionResponse` | 400 · 403 · 429 |
| `DELETE /v1/sessions/current` | 08 | sessão | 204 | 401 |
| `POST /v1/me/deactivate` | 08 | sessão | 204 | 401 |
| `DELETE /v1/me` | 08 | sessão | 204 | 401 |
| `POST /v1/random-call/reports` | EP02 | sessão | 201 `{ id }` | 400 · 401 · 403 · 404 · 413 · 415 · 429 |
| `GET /health/live` · `/health/ready` | — | — | 200 | 503 |

- Sessão: `Authorization: Bearer <accessToken>` (15 min). Sem cookie e sem CORS.
- Resposta sem envelope. Erro em RFC 9457 (`application/problem+json`), com `code`.
- Token do aparelho (400 dias): só no corpo das rotas de sessão.
- Entrar de novo no mesmo aparelho **renova** a sessão e mantém o `sid`.

## Random Call (Socket.IO, só websocket)

Handshake com o JWT de acesso em `auth.token`; recusa em `connect_error.data.code`.
Todo evento de chamada leva `matchId`. Erro de evento volta no ack como `{ code }`.

| Direção | Evento | Dados |
|---------|--------|-------|
| C → S | `queue.join` | sem corpo (mundo todo) ou `{ mode: "nearby", lat, lng, refresh? }` |
| C → S | `queue.leave` | — |
| S → C | `match.found` | `matchId`, `role`, `peer { name, city?, avatarUrl? }`, `iceServers`, `iceTransportPolicy?` (só com `relay`), `distanceM?` (perto, passos de 100 m), `likeEnabled?` |
| C ↔ S | `signal` | `matchId` + `description` ou `candidate` (≤ 16 KB) |
| C → S | `call.connected` | `matchId`, `relay` |
| C → S | `call.skip` · `call.stop` | `matchId` |
| S → C | `match.ended` | `matchId`, `reason` |
| C → S | `call.like` | `matchId` |
| S → C | `call.liked` | `matchId`, `fromPublicId` (só ao par) |
| S → C | `call.mutual_like` | `matchId` (aos dois, uma vez) |

| Variável | Padrão | Uso |
|----------|--------|-----|
| `RANDOM_CALL_ENABLED` | `false` | recusa a fila e a denúncia |
| `NEARBY_CALL_ENABLED` | `false` | recusa a fila Pessoas próximas (`nearby_disabled`) |
| `CALL_LIKE_ENABLED` | `false` | recusa `call.like` e esconde o botão |
| `RANDOM_CALL_ICE_POLICY` | `all` | `relay` manda a web usar só o TURN |
| `TURN_HOST` · `TURN_SECRET` | vazios | STUN e credencial TURN de 1 h ([`turnserver.conf`](../../deploy/turnserver.conf)) |

A fila e os pares ficam na memória: uma instância só; o reinício esvazia a fila.
Latitude e longitude ficam só na memória da fila: não vão para o banco nem para o log.
Região e cidade vêm de `X-Geo-Region` e `X-Geo-City`, definidos pelo proxy e lidos só com `TRUST_PROXY`.

## Verificar

```bash
npm run typecheck && npm run lint && npm test && npm run build
npm run test:e2e   # exige o compose no ar; usa o banco clozzy_test e o bucket clozzy-media-test
npm run openapi    # gera openapi.json (atualize web/src/shared/api/types.ts na mesma entrega)
```

## Árvore

```text
src/
  common/    # ambiente · log · validação · RFC 9457 · limites · saúde
  database/  # TypeORM · migrations (schema clozzy)
  auth/      # TokenService (JWT HS256) · SessionAuthenticator · SessionGuard · código do crachá
  sessions/  # entrar pelo aparelho ou pelo crachá · sair
  accounts/  # /me · foto · desativar · excluir
  media/     # imagem 512×512 WebP sem EXIF · media_assets
  storage/   # porta ObjectStorage → S3
  random-call/ # gateway · fila (matchmaking) · pares (registry) · ICE · denúncias · geo (distância)
test/bdd/    # um arquivo por função do EP01 · ep-02 · ep-03 · ep-05 · limites · migrations
```

O compose usa o nome `clozzy-ep01`: não toca nos volumes de composes anteriores.

## Rollback

`RANDOM_CALL_ENABLED=false` desliga o Random Call. `npm run migration:revert` desfaz a última migration (primeiro a do EP02, depois o schema `clozzy`); `git revert` desfaz o código.
