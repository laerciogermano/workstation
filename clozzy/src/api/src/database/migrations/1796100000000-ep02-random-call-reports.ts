import type { MigrationInterface, QueryRunner } from 'typeorm'

/** EP02: denúncias do Random Call. A fila e a chamada vivem só na memória. */
export class Ep02RandomCallReports1796100000000 implements MigrationInterface {
  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      create table clozzy.random_call_reports (
        id bigint generated always as identity primary key,
        public_id uuid not null unique default uuidv7(),
        match_id uuid not null,
        reporter_id bigint not null references clozzy.accounts (id),
        reported_id bigint not null references clozzy.accounts (id),
        reason text not null check (char_length(reason) between 1 and 280),
        evidence_key text,
        created_at timestamptz not null default now(),
        check (reporter_id <> reported_id)
      )`)
    await db.query(`create index random_call_reports_match_id_idx on clozzy.random_call_reports (match_id)`)
    await db.query(`create index random_call_reports_reporter_id_idx on clozzy.random_call_reports (reporter_id)`)
    await db.query(`create index random_call_reports_reported_id_idx on clozzy.random_call_reports (reported_id)`)
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`drop table clozzy.random_call_reports`)
  }
}
