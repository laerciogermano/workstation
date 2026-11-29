import type { MigrationInterface, QueryRunner } from 'typeorm'

/** Cookies opacos, vencimento da sessão e hash do crachá. */
export class Ep01SessaoCracha1795900000000 implements MigrationInterface {
  async up(db: QueryRunner): Promise<void> {
    await db.query(`alter table clozzy.accounts add column badge_version int not null default 1`)
    await db.query(`alter table clozzy.accounts add column badge_code_hash bytea`)
    await db.query(`
      alter table clozzy.accounts
        add constraint accounts_display_name_len
        check (display_name is null or char_length(display_name) <= 30)`)
    await db.query(`
      create unique index accounts_badge_code_uidx
        on clozzy.accounts (badge_code_hash)
        where badge_code_hash is not null`)

    await db.query(`alter table clozzy.sessions add column device_token_hash bytea`)
    await db.query(`alter table clozzy.sessions add column session_token_hash bytea`)
    await db.query(`alter table clozzy.sessions add column expires_at timestamptz`)
    await db.query(`
      update clozzy.sessions
      set session_token_hash = decode(md5(id::text || clock_timestamp()::text), 'hex')
                             || decode(md5(random()::text || id::text), 'hex'),
          expires_at = now(),
          revoked_at = coalesce(revoked_at, now())
      where session_token_hash is null`)
    await db.query(`alter table clozzy.sessions alter column session_token_hash set not null`)
    await db.query(`alter table clozzy.sessions alter column expires_at set not null`)
    await db.query(`create unique index sessions_session_token_uidx on clozzy.sessions (session_token_hash)`)
    await db.query(`
      create unique index sessions_device_active_uidx
        on clozzy.sessions (device_token_hash)
        where revoked_at is null`)
    await db.query(`create index sessions_device_idx on clozzy.sessions (device_token_hash, id desc)`)
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`drop index clozzy.sessions_device_idx`)
    await db.query(`drop index clozzy.sessions_device_active_uidx`)
    await db.query(`drop index clozzy.sessions_session_token_uidx`)
    await db.query(`alter table clozzy.sessions drop column expires_at`)
    await db.query(`alter table clozzy.sessions drop column session_token_hash`)
    await db.query(`alter table clozzy.sessions drop column device_token_hash`)
    await db.query(`drop index clozzy.accounts_badge_code_uidx`)
    await db.query(`alter table clozzy.accounts drop constraint accounts_display_name_len`)
    await db.query(`alter table clozzy.accounts drop column badge_code_hash`)
    await db.query(`alter table clozzy.accounts drop column badge_version`)
  }
}
