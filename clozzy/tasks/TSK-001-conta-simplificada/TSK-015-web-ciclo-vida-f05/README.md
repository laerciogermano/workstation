# Ciclo de vida F05

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-015-web-ciclo-vida-f05` |
| TSK | [`TSK-015`](../../../7.tasks.md) |
| Origem | F05 |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- TSK-011

## Execução

- `useAccountActions` (sair · desativar · excluir), sem otimismo
- `AccountLifecycleScreen` + 1 `ConfirmSheet` por ação, textos de `components.md`
- Limpeza do aparelho após `204` (D12); unitários com MSW

## Saídas

- Três ações fecham o gate; erro não muda o aparelho

## Documentação

- [Plano EP-01](../../../implementation-plan/EP-01-conta-simplificada.md) · [`components.md`](../../../docs/components.md) · [`web/`](../../../web/README.md)
