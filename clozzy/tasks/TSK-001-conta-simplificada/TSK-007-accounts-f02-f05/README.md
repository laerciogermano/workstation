# Accounts F02 + F05

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-007-accounts-f02-f05` |
| TSK | [`TSK-007`](../../../7.tasks.md) |
| Origem | F02 · F05 desativar/excluir |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- Endpoints `GET /me` · `POST /me/deactivate` · `DELETE /me` · TSK-006

## Execução

- `AccountsModule` / `MeController`: DTO Account (+ URL assinada se avatar)
- Desativar: `status=deactivated` + revoga todas sessões
- Excluir: soft-delete PII + limpa avatar (chama Media) + hash null nas sessões
- Unitários isolados

## Saídas

- Hub 200; deactivate/delete 204; Bearer inválido depois

## Documentação

- Endpoints · modelagem F05 · sequências F02/F05
