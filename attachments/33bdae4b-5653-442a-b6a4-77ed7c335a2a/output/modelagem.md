# Modelagem — Conta simplificada (EP01 · F01–F05)

Canônico: [`clozzy/docs/backend/modelagem-conta-simplificada.md`](../../../clozzy/docs/backend/modelagem-conta-simplificada.md)

## Entidades

| Tabela | F | Uso |
|--------|---|-----|
| `accounts` | F01–F05 | Conta implícita (UUID); hub; status |
| `sessions` | F01, F05 | Aparelho / token; sair = `revoked_at` |
| `media_assets` | F03 | Avatar (`kind=avatar`) |
| — | F04 | Crachá = projeção (sem tabela) |

## Cardinalidade

`accounts` 1—N `sessions` · `accounts` 1—0..1 avatar (`media_assets`)

## Chaves

- PK interna: `bigint identity`
- API: `public_id uuid` (uuidv7)
- Sessão aparelho: `client_uuid` unique enquanto `revoked_at IS NULL`
- Handle: unique parcial `lower(handle)` ativo

## Status account

`active` | `deactivated` | `deleted` (+ `deleted_at` no excluir)

## Fora do escopo

E-mail, senha, termos (EP21).
