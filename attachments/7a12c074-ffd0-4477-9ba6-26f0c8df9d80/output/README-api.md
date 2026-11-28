# Clozzy — API

Backend do EP01 Conta (F01–F05). Stack: [`../docs/backend/tecnologia.md`](../../../clozzy/docs/backend/tecnologia.md) · contratos: [`endpoints`](../../../clozzy/docs/backend/endpoints-conta-simplificada.md) · plano: [`EP-01`](../../../clozzy/implementation-plan/EP-01-conta-simplificada.md).

## Rodar

Node 22.12+ e Docker.

```bash
cd clozzy/api
cp .env.example .env
echo "JWT_SECRET=$(openssl rand -base64 32)" >> .env
docker compose up -d --wait   # postgres 16 :5432 · MinIO :9000 (console :9001)
npm install
npm run migration:run         # reverter: npm run migration:revert
npm run start:dev             # http://localhost:3000/health
```

A API cria o bucket privado ao subir. Exemplos de chamada: [plano](../../../clozzy/implementation-plan/EP-01-conta-simplificada.md#api).

## Rotas

| Rota | F | Resposta |
|------|---|----------|
| `POST /v1/sessions` | F01 · reativar | 200 · 403 `account_deactivated` · 429 |
| `GET /v1/me` | F02 · F04 | 200 `Account` |
| `POST` · `DELETE /v1/me/avatar` | F03 | 200 `Account` · 400 · 413 · 415 |
| `DELETE /v1/sessions/current` | F05 sair | 204 |
| `POST /v1/me/deactivate` | F05 | 204 |
| `DELETE /v1/me` | F05 excluir | 204 |

Fora o `POST /v1/sessions`, todas exigem `Authorization: Bearer` (401).

## Testes

`npm run typecheck` · `npm run lint` · `npm test` · `npm run test:e2e` · `npm run build`

- `npm test`: unitários com doubles, sem Docker.
- `npm run test:e2e`: exige o compose no ar; usa o banco `clozzy_test` e o bucket `clozzy-media-test` (recriados/isolados do lab).

## Árvore

```text
src/
  common/    # env · logger (Pino) · ValidationPipe · envelope de erro · rate limit · CORS · /health
  database/  # TypeORM · migrations (schema clozzy)
  auth/      # hash do clientUuid · JWT · Guard
  sessions/  # POST /sessions · sair
  accounts/  # /me · avatar · entidades accounts e sessions
  media/     # imagem 512² WebP sem EXIF · media_assets
  storage/   # porta ObjectStorage → MinIO/S3
test/bdd/    # F01–F05 · limite · migration
```

Objetos do MinIO ficam em `data/minio` (fora do git).
