# Clozzy — API

Backend do EP01 Conta. Stack: [`../docs/backend/tecnologia.md`](../docs/backend/tecnologia.md) · contratos: [`endpoints`](../docs/backend/endpoints-conta-simplificada.md) · plano: [`EP-01`](../implementation-plan/EP-01-conta-simplificada.md).

## Rodar

Node 22.12+ e Docker.

```bash
cd clozzy/api
cp .env.example .env
docker compose up -d --wait   # postgres 16 :5432 · MinIO :9000 (console :9001)
npm install
npm run start:dev             # http://localhost:3000/health
```

`npm run typecheck` · `npm run lint` · `npm test` · `npm run test:e2e` · `npm run build`

- Os testes não precisam do Docker.
- Objetos do MinIO ficam em `data/minio` (fora do git).
- `JWT_SECRET`, `DATABASE_URL`, `S3_*` e `SESSIONS_RATE_LIMIT` já estão no `.env.example`, mas ainda não são lidos pela API.

## Árvore

```text
src/
  main.ts · app.module.ts
  common/    # env · logger (Pino) · ValidationPipe · envelope de erro · CORS/prefixo/helmet · /health
test/        # e2e do setup
docker-compose.yml
```

## Pendente (card Implementar backend)

TSK-003…009: migration, auth JWT, storage, sessões, avatar, conta, rate limit e BDD e2e.
