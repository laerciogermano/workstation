# Foto de perfil F03

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-013-web-avatar-f03` |
| TSK | [`TSK-013`](../../../7.tasks.md) |
| Origem | F03 |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- TSK-012

## Execução

- `useUploadAvatar` · `useRemoveAvatar` (gravam `Account` em `['me']`)
- `AvatarScreen` com `AvatarEditor`; erros por `error.code`; mantém o arquivo no erro
- Sem percentual de progresso (D13); unitários com MSW

## Saídas

- Salvar e remover refletem no hub

## Documentação

- [Plano EP-01](../../../implementation-plan/EP-01-conta-simplificada.md) · [`components.md`](../../../docs/components.md) · [`web/`](../../../web/README.md)
