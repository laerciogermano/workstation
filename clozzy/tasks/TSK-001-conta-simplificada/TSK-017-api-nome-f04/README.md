# API nome F04

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-017-api-nome-f04` |
| TSK | [`TSK-017`](../../../7.tasks.md) |
| Origem | F02 · F04 |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- TSK-009

## Execução

- `PATCH /v1/me` com `UpdateMeDto` (D20); `PATCH` no CORS
- Unitários + `f04-nome.e2e-spec.ts`
- Atualizar `endpoints`

## Saídas

- BDDs F04 verdes

## Documentação

- [Plano EP-01](../../../implementation-plan/EP-01-conta-simplificada.md) · [`endpoints`](../../../docs/backend/endpoints-conta-simplificada.md) · [`modelagem`](../../../docs/backend/modelagem-conta-simplificada.md)
