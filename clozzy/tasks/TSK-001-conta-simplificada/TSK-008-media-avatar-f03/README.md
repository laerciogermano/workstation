# Media avatar F03

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-008-media-avatar-f03` |
| TSK | [`TSK-008`](../../../7.tasks.md) |
| Origem | F03 |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- Endpoints avatar · TSK-005 Storage · TSK-006 Accounts base

## Execução

- `MediaService`: mime real · ≤5 MiB · EXIF off · crop 512² · WebP; `AvatarController` em `accounts/` (D1)
- Ordem de gravação e limpeza conforme D9
- Troca: soft-delete asset antigo + delete objeto; remove idempotente
- Unitários com Storage mock

## Saídas

- POST/DELETE `/v1/me/avatar` → Account; erros 413/415/400

## Documentação

- Endpoints F03 · sequência avatar · componentes Media
