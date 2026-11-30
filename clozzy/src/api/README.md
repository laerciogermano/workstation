# Clozzy — API (EP01)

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
| `GET /health/live` · `/health/ready` | — | — | 200 | 503 |

- Sessão: `Authorization: Bearer <accessToken>` (15 min). Sem cookie e sem CORS.
- Resposta sem envelope. Erro em RFC 9457 (`application/problem+json`), com `code`.
- Token do aparelho (400 dias): só no corpo das rotas de sessão.
- Entrar de novo no mesmo aparelho **renova** a sessão e mantém o `sid`.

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
  database/  # TypeORM · migration do EP01 (schema clozzy)
  auth/      # TokenService (JWT HS256) · SessionGuard · código do crachá
  sessions/  # entrar pelo aparelho ou pelo crachá · sair
  accounts/  # /me · foto · desativar · excluir
  media/     # imagem 512×512 WebP sem EXIF · media_assets
  storage/   # porta ObjectStorage → S3
test/bdd/    # um arquivo por função · limites · migration
```

O compose usa o nome `clozzy-ep01`: não toca nos volumes de composes anteriores.

## Rollback

`npm run migration:revert` desfaz o schema `clozzy`; `git revert` desfaz o código.
