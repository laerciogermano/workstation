# Clozzy — EP01 Conta simplificada

Conta sem cadastro: entrada pelo aparelho, nome, foto, tema, cartão com QR, entrada por crachá e saída.
Especificação: [documento técnico](../docs/documento-tecnico/clozzy-documento-tecnico.html) (EP01).

| Pasta | O que é |
|-------|---------|
| [`api/`](api/README.md) | NestJS 12 · PostgreSQL 18 · armazenamento S3 |
| [`web/`](web/README.md) | React 19 · React Router 8 · TanStack Query 5 · Vite 8 |

## Rodar no lab

Node.js 26 (`.nvmrc`), npm 12 e Docker.

```bash
cd clozzy/src/api && cp .env.example .env
echo "BADGE_SECRET=$(openssl rand -base64 32)" >> .env
echo "JWT_SECRET=$(openssl rand -base64 32)" >> .env
docker compose up -d --wait
npm ci && npm run migration:run && npm run start:dev   # http://localhost:3000

# em outro terminal
cd clozzy/src/web && npm ci && npm run dev             # http://localhost:5173
```

Use Chrome ou Firefox em `localhost`.

Porta ocupada: exporte `POSTGRES_PORT`, `S3_PORT` ou `S3_CONSOLE_PORT` antes do `docker compose` e ajuste `DATABASE_URL`, `S3_ENDPOINT` e `S3_PUBLIC_ENDPOINT` no `.env`. Na web, use `API_ORIGIN` e `STORAGE_ORIGIN`.

## CI

[`.github/workflows/clozzy.yml`](../../.github/workflows/clozzy.yml): instalar, tipos, lint, testes, build e e2e.
