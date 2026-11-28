# Migration EP01

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-003-migration-ep01` |
| TSK | [`TSK-003`](../../../7.tasks.md) |
| Origem | modelagem |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- [`modelagem-conta-simplificada.md`](../../../docs/backend/modelagem-conta-simplificada.md) (DDL + índices)
- TSK-002 concluída

## Execução

- TypeORM migration: `accounts` · `sessions` · `media_assets` + FKs/índices
- Entities alinhadas ao DDL; migration cria o schema `clozzy`; `public_id` uuidv7 gerado na API (D7)
- Rollback da migration testado

## Saídas

- `npm run migration:run` / `revert` ok

## Documentação

- Modelagem · plano EP-01
