# Sessions F01 + sair

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-006-sessions-f01` |
| TSK | [`TSK-006`](../../../7.tasks.md) |
| Origem | F01 · F05 sair |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- Endpoints `POST /sessions` · `DELETE /sessions/current` · sequências F01 · TSK-003/004

## Execução

- `SessionsModule`: todos os ramos F01 (novo · reuso · revogada · deactivated ± reactivate · corrida unique)
- Rate-limit 10/min IP no POST
- `DELETE /sessions/current` → `revoked_at`; unitários + stubs

## Saídas

- Contratos 200/403/429/204 conforme doc

## Documentação

- [`endpoints`](../../../docs/backend/endpoints-conta-simplificada.md) · [`diagramas`](../../../docs/backend/diagramas-sequencia-conta-simplificada.md)
