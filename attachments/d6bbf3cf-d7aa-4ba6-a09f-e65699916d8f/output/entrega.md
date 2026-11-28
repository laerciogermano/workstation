# Entrega — setup da aplicação backend

## Feito (TSK-002)
- App em [`clozzy/api/`](../../../clozzy/api/README.md): NestJS 11 · TS strict · Node 22
- `common/`: validação de ambiente, Pino (redige `Authorization` e cookie), `ValidationPipe`, envelope `{ error: { code, message } }` (inclui 404 e 500)
- Prefixo `/v1` (fora o `/health`) · CORS só para `WEB_ORIGIN` · `TRUST_PROXY` · helmet
- `docker-compose.yml`: PostgreSQL 16 + MinIO (digest e CORS da decisão D4) · `.env.example`

## Verificado
- `typecheck` · `lint` · `test` (9/9) · `test:e2e` (9/9) · `build` ok
- API real: `/health` 200, 404 no envelope, preflight CORS ok, token ausente do log
- Compose: Postgres saudável; MinIO responde, grava no volume e libera CORS só para a origem web (arm64/Colima; Linux não testado)
- `npm audit`: 0 em produção; 19 moderadas só em dependências de desenvolvimento (cadeia do Jest)

## Decisões
- `@nestjs/config` 4 (o 12 é só ESM)
- Mensagens de erro de bibliotecas são trocadas por texto fixo, para não repetir o body (`clientUuid`)

## Pendente (card Implementar backend)
- TSK-003…009; banco e MinIO ainda não são acessados pela API
