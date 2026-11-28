# BDD e2e EP01

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-009-bdd-e2e-ep01` |
| TSK | [`TSK-009`](../../../7.tasks.md) |
| Origem | EP01 |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- TSK-006…008 verdes · BDDs no [`plano`](../../../implementation-plan/EP-01-conta-simplificada.md#bdds-aceite)
- Compose PG + MinIO reais

## Execução

- Suíte e2e Nest **sem mock/stub**: F01 ramos · F02 · F03 · F05 sair/desativar/excluir/reativar
- `SESSIONS_RATE_LIMIT` alto no ambiente de teste (D6)
- Evidência: testes verdes no CI/local

## Saídas

- `test/bdd/*` verde; critérios de pronto do épico fechados

## Documentação

- Plano EP-01 · processo desenvolvimento (BDD e2e sem doubles)
