# Scaffold API Nest

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-002-scaffold-api` |
| TSK | [`TSK-002`](../../../7.tasks.md) |
| Origem | infra |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- [`tecnologia.md`](../../../docs/backend/tecnologia.md) · [`componentes`](../../../docs/backend/componentes-arquiteturais.md) (árvore Nest)

## Execução

- Scaffold Nest 11 + TS strict · `Common` (envelope erro · ValidationPipe · Pino)
- `docker-compose.yml`: Postgres 16 + MinIO (`MINIO_DATA_DIR` no disco)
- `GET /health` · `.env.example`

## Saídas

- App sobe; health 200; compose sobe PG/MinIO

## Documentação

- Plano: [`EP-01`](../../../implementation-plan/EP-01-conta-simplificada.md) · tech
