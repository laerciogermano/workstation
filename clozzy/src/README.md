# Clozzy — EP01 a EP05

- **EP01:** conta sem cadastro: entrada pelo aparelho, nome, foto, tema, cartão com QR, entrada por crachá e saída.
- **EP02:** duas pessoas ao acaso em vídeo (WebRTC P2P), com conversa só durante a chamada, pular, parar e denunciar. A Conta abre por cima sem encerrar a chamada.
- **EP03:** Pessoas próximas: a mesma chamada, pareada por localização.
- **EP04:** sem rosto na imagem, a sua câmera fica preta. A detecção roda no navegador.
- **EP05:** Curtir o par; curtida mútua gera aviso.

Especificação: [documento técnico](../docs/documento-tecnico/clozzy-documento-tecnico.html).

| Pasta | O que é |
|-------|---------|
| [`api/`](api/README.md) | NestJS 12 · PostgreSQL 18 · armazenamento S3 · Socket.IO |
| [`web/`](web/README.md) | React 19 · React Router 8 · TanStack Query 5 · Vite 8 · WebRTC |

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
# celular na mesma rede (câmera): gere .certs/ e use --host
# openssl req -x509 -newkey rsa:2048 -nodes -keyout .certs/key.pem -out .certs/cert.pem -days 30 \
#   -subj "/CN=clozzy-lab" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:<SEU-IP>"
# npm run dev -- --host   # https://<SEU-IP>:5173/ — aceite o aviso do certificado
```

Use Chrome ou Firefox em `localhost`. No celular, só HTTPS libera câmera e microfone.

**Random Call:** o `.env.example` já traz `RANDOM_CALL_ENABLED`, `NEARBY_CALL_ENABLED` (EP03) e `CALL_LIKE_ENABLED` (EP05) ligadas; num `.env` antigo, acrescente as variáveis (sem elas a função fica desligada).
O par se forma com dois navegadores, ou com uma janela anônima. Sem `TURN_HOST`, a chamada só conecta na mesma rede.

Porta ocupada: exporte `POSTGRES_PORT`, `S3_PORT` ou `S3_CONSOLE_PORT` antes do `docker compose` e ajuste `DATABASE_URL`, `S3_ENDPOINT` e `S3_PUBLIC_ENDPOINT` no `.env`. Na web, use `API_ORIGIN` e `STORAGE_ORIGIN`.

## CI

[`.github/workflows/clozzy.yml`](../../.github/workflows/clozzy.yml): instalar, tipos, lint, testes, build e e2e.
