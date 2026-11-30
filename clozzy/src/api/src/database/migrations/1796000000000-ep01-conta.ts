import type { MigrationInterface, QueryRunner } from 'typeorm'

/** EP01: contas, sessões por aparelho e fotos no schema `clozzy`. Exige PostgreSQL 18 (uuidv7). */
export class Ep01Conta1796000000000 implements MigrationInterface {
  async up(db: QueryRunner): Promise<void> {
    await db.query(`create schema if not exists clozzy`)

    await db.query(`
      create table clozzy.accounts (
        id bigint generated always as identity primary key,
        public_id uuid not null unique default uuidv7(),
        handle text check (handle is null or handle ~ '^[a-z0-9_]{3,30}$'),
        display_name text check (char_length(display_name) <= 30),
        avatar_asset_id bigint,
        status text not null default 'active' check (status in ('active', 'deactivated', 'deleted')),
        badge_version int not null default 1,
        badge_code_hash bytea,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        deleted_at timestamptz
      )`)
    await db.query(`
      create unique index accounts_handle_active_uidx
        on clozzy.accounts (lower(handle)) where deleted_at is null and handle is not null`)
    await db.query(`
      create unique index accounts_badge_code_uidx
        on clozzy.accounts (badge_code_hash) where badge_code_hash is not null`)

    await db.query(`
      create table clozzy.sessions (
        id bigint generated always as identity primary key,
        public_id uuid not null unique default uuidv7(),
        account_id bigint not null references clozzy.accounts (id) on delete cascade,
        device_id uuid,
        user_agent text,
        ip inet,
        created_at timestamptz not null default now(),
        last_seen_at timestamptz not null default now(),
        expires_at timestamptz not null,
        revoked_at timestamptz
      )`)
    await db.query(`create index sessions_account_id_idx on clozzy.sessions (account_id)`)
    await db.query(`
      create unique index sessions_device_active_uidx
        on clozzy.sessions (device_id) where revoked_at is null`)
    await db.query(`create index sessions_device_idx on clozzy.sessions (device_id, id desc)`)

    await db.query(`
      create table clozzy.media_assets (
        id bigint generated always as identity primary key,
        public_id uuid not null unique default uuidv7(),
        account_id bigint not null references clozzy.accounts (id) on delete cascade,
        kind text not null check (kind in ('avatar')),
        storage_key text not null,
        mime_type text not null,
        byte_size bigint not null check (byte_size > 0),
        created_at timestamptz not null default now(),
        deleted_at timestamptz
      )`)
    await db.query(`create index media_assets_account_id_idx on clozzy.media_assets (account_id)`)

    await db.query(`
      alter table clozzy.accounts add constraint accounts_avatar_asset_id_fkey
        foreign key (avatar_asset_id) references clozzy.media_assets (id) on delete set null`)
    await db.query(`create index accounts_avatar_asset_id_idx on clozzy.accounts (avatar_asset_id)`)
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`alter table clozzy.accounts drop constraint accounts_avatar_asset_id_fkey`)
    await db.query(`drop table clozzy.sessions`)
    await db.query(`drop table clozzy.media_assets`)
    await db.query(`drop table clozzy.accounts`)
    await db.query(`drop schema clozzy`)
  }
}
