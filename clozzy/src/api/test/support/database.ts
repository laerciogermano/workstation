import { DataSource } from 'typeorm'
import { databaseUrl } from './test-env.js'

/** Recria um banco vazio, usando o banco `postgres` para administrar. */
export async function recreateDatabase(name: string): Promise<void> {
  const admin = await new DataSource({ type: 'postgres', url: databaseUrl('postgres') }).initialize()
  try {
    await admin.query(`drop database if exists ${name} with (force)`)
    await admin.query(`create database ${name}`)
  } finally {
    await admin.destroy()
  }
}
