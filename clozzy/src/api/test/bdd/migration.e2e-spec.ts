import { DataSource } from 'typeorm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { typeormOptions } from '../../src/database/typeorm.options.js'
import { recreateDatabase } from '../support/database.js'
import { databaseUrl } from '../support/test-env.js'

describe('migrations', () => {
  let db: DataSource
  const connect = async () => (db = await new DataSource(typeormOptions(databaseUrl('clozzy_migration_test'))).initialize())
  /** Cada comando do CLI é uma conexão nova (e o `search_path` passa a achar o schema `clozzy`). */
  const reconnect = async () => {
    await db.destroy()
    await connect()
  }

  beforeAll(async () => {
    await recreateDatabase('clozzy_migration_test')
    await connect()
  })
  afterAll(() => db.destroy())

  const names = async (sql: string) => (await db.query<{ name: string }[]>(sql)).map((row) => row.name)
  const tables = () =>
    names(`select table_name as name from information_schema.tables where table_schema = 'clozzy' order by 1`)

  it('aplica, reverte e reaplica', async () => {
    await db.runMigrations()
    await expect(tables()).resolves.toEqual([
      'accounts',
      'media_assets',
      'random_call_reports',
      'sessions',
    ])
    await expect(names(`select indexname as name from pg_indexes where schemaname = 'clozzy'`)).resolves.toEqual(
      expect.arrayContaining([
        'accounts_handle_active_uidx',
        'accounts_badge_code_uidx',
        'accounts_avatar_asset_id_idx',
        'sessions_account_id_idx',
        'sessions_device_active_uidx',
        'sessions_device_idx',
        'media_assets_account_id_idx',
        'random_call_reports_match_id_idx',
        'random_call_reports_reporter_id_idx',
        'random_call_reports_reported_id_idx',
      ]),
    )
    // as entidades batem com o DDL: o TypeORM não proporia mudar colunas
    const pending = await db.driver.createSchemaBuilder().log()
    expect(pending.upQueries.map((q) => q.query).filter((q) => /\b(ADD|DROP) COLUMN\b|ALTER COLUMN/i.test(q))).toEqual([])

    await reconnect()
    await expect(db.runMigrations()).resolves.toEqual([])
    // a de EP02 sai sozinha; a de EP01 leva o schema
    await db.undoLastMigration()
    await expect(tables()).resolves.toEqual(['accounts', 'media_assets', 'sessions'])
    await reconnect()
    await db.undoLastMigration()
    await expect(names(`select nspname as name from pg_namespace where nspname = 'clozzy'`)).resolves.toEqual([])

    await reconnect()
    await expect(db.runMigrations()).resolves.toHaveLength(2)
    await expect(tables()).resolves.toHaveLength(4)
  })
})
