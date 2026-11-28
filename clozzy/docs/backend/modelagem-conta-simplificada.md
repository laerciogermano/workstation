# Modelagem — Conta simplificada (EP01 · F01–F05)

**Escopo:** sessão por UUID do aparelho, hub Conta, foto, crachá (derivado), sair/desativar/excluir.  
**Fora:** e-mail, senha, termos, completar cadastro (EP21).  
**Banco:** PostgreSQL · defaults [`core/…/06-banco-postgresql/POSTGRES.md`](../../../core/definir-projeto-moderno/06-banco-postgresql/POSTGRES.md).

## Modelo

```
accounts 1 ─── N sessions
accounts 1 ─── 0..1 avatar via media_assets (kind=avatar)
crachá = projeção (account + avatar) — sem tabela
```

| Entidade | Papel |
|----------|--------|
| `accounts` | Conta criada no 1º UUID (F01); hub (F02); status (F05) |
| `sessions` | Aparelho/sessão ativa (F01, F05 sair) |
| `media_assets` | Foto de perfil (F03) |

## Tabelas

### `accounts`

| Coluna | Tipo | Regra |
|--------|------|--------|
| `id` | `bigint generated always as identity` | PK interna |
| `public_id` | `uuid` NOT NULL UNIQUE | ID API (uuidv7) |
| `handle` | `text` NULL | `@`; unique parcial ativo; placeholder UI até setar |
| `display_name` | `text` NULL | |
| `avatar_asset_id` | `bigint` NULL FK → `media_assets` | ON DELETE SET NULL |
| `status` | `text` NOT NULL | `active` \| `deactivated` \| `deleted` |
| `created_at` / `updated_at` | `timestamptz` NOT NULL | |
| `deleted_at` | `timestamptz` NULL | soft delete (excluir) |

Constraints: `CHECK (status IN (…))`; `CHECK (handle IS NULL OR handle ~ '^[a-z0-9_]{3,30}$')`; unique parcial `(lower(handle)) WHERE deleted_at IS NULL AND handle IS NOT NULL`.

### `sessions`

| Coluna | Tipo | Regra |
|--------|------|--------|
| `id` | `bigint generated always as identity` | PK |
| `public_id` | `uuid` NOT NULL UNIQUE | |
| `account_id` | `bigint` NOT NULL FK → `accounts` | ON DELETE CASCADE |
| `client_uuid` | `uuid` NOT NULL | UUID local do aparelho |
| `token_hash` | `text` NOT NULL | hash do token de sessão |
| `user_agent` | `text` NULL | |
| `ip` | `inet` NULL | |
| `created_at` / `last_seen_at` | `timestamptz` NOT NULL | |
| `revoked_at` | `timestamptz` NULL | sair deste aparelho |

Unique parcial: `(client_uuid) WHERE revoked_at IS NULL`.

### `media_assets`

| Coluna | Tipo | Regra |
|--------|------|--------|
| `id` | `bigint generated always as identity` | PK |
| `public_id` | `uuid` NOT NULL UNIQUE | |
| `account_id` | `bigint` NOT NULL FK → `accounts` | ON DELETE CASCADE |
| `kind` | `text` NOT NULL | só `avatar` neste EP |
| `storage_key` | `text` NOT NULL | objeto privado |
| `mime_type` | `text` NOT NULL | |
| `byte_size` | `bigint` NOT NULL CHECK > 0 | |
| `created_at` | `timestamptz` NOT NULL | |
| `deleted_at` | `timestamptz` NULL | remover foto |

`CHECK (kind IN ('avatar'))`.

## DDL (referência)

```sql
create table accounts (
  id bigint generated always as identity primary key,
  public_id uuid not null unique,
  handle text,
  display_name text,
  avatar_asset_id bigint,
  status text not null default 'active'
    check (status in ('active', 'deactivated', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (handle is null or handle ~ '^[a-z0-9_]{3,30}$')
);

create unique index accounts_handle_active_uidx
  on accounts (lower(handle))
  where deleted_at is null and handle is not null;

create table sessions (
  id bigint generated always as identity primary key,
  public_id uuid not null unique,
  account_id bigint not null references accounts (id) on delete cascade,
  client_uuid uuid not null,
  token_hash text not null,
  user_agent text,
  ip inet,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index sessions_account_id_idx on sessions (account_id);
create unique index sessions_client_uuid_active_uidx
  on sessions (client_uuid)
  where revoked_at is null;

create table media_assets (
  id bigint generated always as identity primary key,
  public_id uuid not null unique,
  account_id bigint not null references accounts (id) on delete cascade,
  kind text not null check (kind in ('avatar')),
  storage_key text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index media_assets_account_id_idx on media_assets (account_id);

alter table accounts
  add constraint accounts_avatar_asset_id_fkey
  foreign key (avatar_asset_id) references media_assets (id) on delete set null;
```

## Queries críticas → índices

| # | Query | Índice |
|---|--------|--------|
| 1 | Abrir app: sessão ativa por `client_uuid` | `sessions_client_uuid_active_uidx` |
| 2 | Hub Conta por `accounts.public_id` | unique `public_id` |
| 3 | Sessões do account (sair / listar aparelhos) | `sessions_account_id_idx` |
| 4 | Handle disponível | `accounts_handle_active_uidx` |
| 5 | Assets do account | `media_assets_account_id_idx` |

## Comportamento (F01–F05)

| F | Regra de dados |
|---|----------------|
| F01 | Sem sessão ativa p/ `client_uuid` → cria `accounts` + `sessions` |
| F02 | Lê account (+ avatar); handle null → UI `@voce` |
| F03 | Insert `media_assets` (avatar); aponta `avatar_asset_id`; remover → `deleted_at` + SET NULL |
| F04 | Sem persistência — monta de `public_id`, handle, avatar |
| F05 sair | `sessions.revoked_at = now()`; cliente apaga UUID local |
| F05 desativar | `status = deactivated` |
| F05 excluir | `status = deleted`, `deleted_at = now()`; revoga sessões |

## Fora deste EP (ganchos)

- `email`, `password_hash`, aceite de termos → EP21 (colunas/tabelas futuras em `accounts` / `legal_acceptances`).
- Multi-device com login formal → várias `sessions` no mesmo `account_id` após vínculo.

## Rollback

Remover tabelas `sessions`, `media_assets`, `accounts` (nessa ordem após dropar FK de avatar) ou reverter a migration que as criou.
