# Sessão F01 na web

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-011-web-sessao-f01` |
| TSK | [`TSK-011`](../../../7.tasks.md) |
| Origem | F01 · F05 reativar |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- TSK-010
- Plano: D10 · D11 · sequência F01

## Execução

- `SessionScreen` (ativa · saiu · reativar)
- `signIn({ reactivate })`; gate usa a tela
- `account_deactivated` no cache Query reabre o gate
- Unitários com MSW

## Saídas

- Entrar, reativar e cancelar conforme contrato

## Documentação

- [Plano EP-01](../../../implementation-plan/EP-01-conta-simplificada.md) · [`components.md`](../../../docs/components.md) · [`web/`](../../../web/README.md)
