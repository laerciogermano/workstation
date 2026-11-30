# Modelagem — Conta simplificada (EP01 · F01–F03, F06, F08)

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
| `accounts` | Conta criada no 1º UUID (F01); hub (F02); status (F08) |
| `sessions` | Sessões e vínculo UUID do aparelho → conta (F01, F08) |
| `media_assets` | Foto de perfil (F03) |

## Tabelas

### `accounts`

Conta implícita criada no 1º UUID do aparelho: identidade pública (`public_id`, handle, nome), ponteiro do avatar e ciclo de vida (ativa / desativada / excluída).

| Coluna | Tipo | Regra | Descrição |
|--------|------|--------|-----------|
| `id` | `bigint generated always as identity` | PK interna | Identificador interno; não exposto na API |
| `public_id` | `uuid` NOT NULL UNIQUE | ID API (uuidv7) | Identificador estável da conta para clientes e crachá |
| `handle` | `text` NULL | `@`; unique parcial ativo; placeholder UI até setar | Apelido público (`@voce` na UI enquanto null) |
| `display_name` | `text` NULL | | Nome exibido no hub / crachá |
| `avatar_asset_id` | `bigint` NULL FK → `media_assets` | ON DELETE SET NULL | Foto de perfil atual; null = sem foto |
| `status` | `text` NOT NULL | `active` \| `deactivated` \| `deleted` | Ciclo de vida: ativa, desativada ou excluída |
| `created_at` | `timestamptz` NOT NULL | | Quando a conta implícita nasceu (1º UUID) |
| `updated_at` | `timestamptz` NOT NULL | | Última alteração de dados da conta |
| `deleted_at` | `timestamptz` NULL | soft delete (excluir) | Momento da exclusão; null = não excluída |

Constraints: `CHECK (status IN (…))`; `CHECK (handle IS NULL OR handle ~ '^[a-z0-9_]{3,30}$')`; unique parcial `(lower(handle)) WHERE deleted_at IS NULL AND handle IS NOT NULL`.

### `sessions`

Sessão de um aparelho ligada à conta: hash do UUID local, metadados de origem e revogação. As linhas revogadas guardam o vínculo aparelho → conta: **não expurgar** o hash de conta não excluída.

| Coluna | Tipo | Regra | Descrição |
|--------|------|--------|-----------|
| `id` | `bigint generated always as identity` | PK | Identificador interno da sessão |
| `public_id` | `uuid` NOT NULL UNIQUE | | ID público da sessão (listar / revogar aparelhos) |
| `account_id` | `bigint` NOT NULL FK → `accounts` | ON DELETE CASCADE | Conta dona desta sessão de aparelho |
| `client_uuid_hash` | `bytea` NULL | SHA-256 do UUID v4; null = desvinculado (conta excluída) | Credencial do aparelho; nunca em claro |
| `user_agent` | `text` NULL | | UA do aparelho no login/abertura (auditoria) |
| `ip` | `inet` NULL | | IP de origem na criação/último uso |
| `created_at` | `timestamptz` NOT NULL | | Quando a sessão foi criada |
| `last_seen_at` | `timestamptz` NOT NULL | | Última atividade autenticada neste aparelho |
| `revoked_at` | `timestamptz` NULL | sair / desativar / excluir | Fim da sessão; null = ainda válida |

Unique parcial: `(client_uuid_hash) WHERE revoked_at IS NULL`. Conta do aparelho = linha mais recente (`id` maior) com o hash.

### `media_assets`

Metadados de arquivo no object storage (neste EP só avatar): dono, chave, mime, tamanho e soft delete; o binário não fica no Postgres.

| Coluna | Tipo | Regra | Descrição |
|--------|------|--------|-----------|
| `id` | `bigint generated always as identity` | PK | Identificador interno do arquivo |
| `public_id` | `uuid` NOT NULL UNIQUE | | ID público do asset (URLs assinadas) |
| `account_id` | `bigint` NOT NULL FK → `accounts` | ON DELETE CASCADE | Dono do arquivo (upload da foto) |
| `kind` | `text` NOT NULL | só `avatar` neste EP | Tipo de mídia; neste EP apenas avatar |
| `storage_key` | `text` NOT NULL | objeto privado | Chave no MinIO (lab · disco local); mesma chave se o endpoint for R2/S3 |
| `mime_type` | `text` NOT NULL | | Content-Type (ex.: `image/jpeg`) |
| `byte_size` | `bigint` NOT NULL CHECK > 0 | | Tamanho em bytes do objeto |
| `created_at` | `timestamptz` NOT NULL | | Quando o upload foi gravado |
| `deleted_at` | `timestamptz` NULL | remover / trocar / excluir conta | Soft delete (objeto sai do storage); null = vigente |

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
  client_uuid_hash bytea,
  user_agent text,
  ip inet,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index sessions_account_id_idx on sessions (account_id);
create unique index sessions_client_uuid_active_uidx
  on sessions (client_uuid_hash)
  where revoked_at is null;
create index sessions_client_uuid_idx
  on sessions (client_uuid_hash, id desc);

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
| 1 | Abrir app: última sessão por `client_uuid_hash` | `sessions_client_uuid_idx` |
| 2 | Hub Conta por `accounts.public_id` | unique `public_id` |
| 3 | Sessões do account (sair / listar aparelhos) | `sessions_account_id_idx` |
| 4 | Handle disponível | `accounts_handle_active_uidx` |
| 5 | Assets do account | `media_assets_account_id_idx` |

## Comportamento (F01–F03, F06, F08)

| F | Regra de dados |
|---|----------------|
| F01 | Hash conhecido → mesma conta (reusa sessão ativa ou insere outra); desconhecido → cria `accounts` + `sessions`; desativada só volta com `reactivate` (`status = active`) |
| F02 | Lê account (+ avatar); handle null → UI `@voce` |
| F03 | Insert `media_assets` (avatar); aponta `avatar_asset_id`; remover → `deleted_at` + SET NULL |
| F06 | Sem persistência — monta de `public_id`, handle, avatar |
| F08 sair | `sessions.revoked_at = now()`; hash mantido |
| F08 desativar | `status = deactivated`; revoga sessões; hash mantido |
| F08 excluir | `status = deleted`, `deleted_at = now()`; `handle`, `display_name`, `avatar_asset_id` = null; avatar soft-delete + apaga objeto; sessões revogadas com `client_uuid_hash = null` |

## Fora deste EP (ganchos)

- `email`, `password_hash`, aceite de termos → EP21 (colunas/tabelas futuras em `accounts` / `legal_acceptances`).
- Multi-device com login formal → várias `sessions` no mesmo `account_id` após vínculo.

## Rollback

Remover tabelas `sessions`, `media_assets`, `accounts` (nessa ordem após dropar FK de avatar) ou reverter a migration que as criou.
