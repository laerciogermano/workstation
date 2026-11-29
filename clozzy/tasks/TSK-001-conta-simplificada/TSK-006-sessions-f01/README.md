# Sessions F01 + sair

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-006-sessions-f01` |
| TSK | [`TSK-006`](../../../7.tasks.md) |
| Origem | F01 · F08 sair |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- Endpoints `POST /sessions` · `DELETE /sessions/current` · sequências F01 · TSK-003/004/005

## Execução

- `SessionsModule`: todos os ramos F01 (novo · reuso · revogada · deactivated ± reactivate · corrida unique)
- Cria `AccountsModule` base: `createImplicit` · `reactivate` · `toDto` (URL assinada via `MediaService.signedUrl`) (D1 · D2)
- Rate-limit por IP no POST: `SESSIONS_RATE_LIMIT`, padrão 10/min (D6)
- `DELETE /sessions/current` → `revoked_at`; unitários + stubs

## Saídas

- Contratos 200/403/429/204 conforme doc

## Documentação

- [`endpoints`](../../../docs/backend/endpoints-conta-simplificada.md) · [`diagramas`](../../../docs/backend/diagramas-sequencia-conta-simplificada.md)
