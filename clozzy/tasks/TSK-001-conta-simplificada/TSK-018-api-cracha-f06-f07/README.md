# API crachá F06 e F07

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-018-api-cracha-f06-f07` |
| TSK | [`TSK-018`](../../../7.tasks.md) |
| Origem | F06 · F07 |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- TSK-009

## Execução

- Migration `badge_version` + `badge_code_hash`; `BADGE_SECRET`
- `BadgeCodeService` (D23) · `GET /v1/me/badge` · `POST /v1/sessions/badge` (D24, D6)
- Excluir zera o hash; código fora do log
- Unitários + `f07-cracha.e2e-spec.ts`
- Atualizar `endpoints`, `modelagem`, `diagramas`

## Saídas

- BDDs F06 e F07 verdes; migration aplica e reverte

## Documentação

- [Plano EP-01](../../../implementation-plan/EP-01-conta-simplificada.md) · [`endpoints`](../../../docs/backend/endpoints-conta-simplificada.md) · [`modelagem`](../../../docs/backend/modelagem-conta-simplificada.md)
