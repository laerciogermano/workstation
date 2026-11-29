# E2E integrado e CI

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-016-e2e-integracao-ci` |
| TSK | [`TSK-016`](../../../7.tasks.md) |
| Origem | EP01 |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- TSK-017 · 018 · 020 · 021 · 022 · 023
- BDDs web no [plano](../../../implementation-plan/EP-01-conta-simplificada.md#bdds-aceite)

## Execução

- Playwright contra web + API + PG + MinIO reais, mobile e desktop
- `.github/workflows/clozzy.yml`: typecheck · lint · test · build · e2e
- Atualizar `web/README.md`

## Saídas

- `web/e2e/` verde no CI, sem doubles; critérios de pronto fechados

## Documentação

- [Plano EP-01](../../../implementation-plan/EP-01-conta-simplificada.md) · [`components.md`](../../../docs/components.md) · [`web/`](../../../web/README.md)
