import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { typeormOptions } from '../src/database/typeorm.options.js'
import { recreateDatabase } from './support/database.js'
import { databaseUrl } from './support/test-env.js'

export default async function globalSetup(): Promise<void> {
  await recreateDatabase('clozzy_test')
  const db = await new DataSource(typeormOptions(databaseUrl('clozzy_test'))).initialize()
  await db.runMigrations()
  await db.destroy()
}
