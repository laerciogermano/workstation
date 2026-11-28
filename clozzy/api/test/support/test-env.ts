import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'

const root = join(__dirname, '..', '..')
const file = [join(root, '.env'), join(root, '.env.example')].find((path) => existsSync(path)) as string
/** Variáveis do ambiente vencem as do `.env` do lab. */
const lab = { ...parseEnv(readFileSync(file, 'utf8')), ...process.env }

export function databaseUrl(name: string): string {
  const url = new URL(lab.DATABASE_URL as string)
  url.pathname = `/${name}`
  return url.toString()
}

/** Banco e bucket separados: os testes não tocam nos dados do lab. */
export const testEnv: Record<string, string> = {
  PORT: '3000',
  WEB_ORIGIN: lab.WEB_ORIGIN ?? 'http://localhost:5173',
  TRUST_PROXY: 'false',
  LOG_LEVEL: 'silent',
  DATABASE_URL: databaseUrl('clozzy_test'),
  JWT_SECRET: 'segredo-apenas-para-os-testes-0123456789',
  S3_ENDPOINT: lab.S3_ENDPOINT as string,
  S3_PUBLIC_ENDPOINT: lab.S3_ENDPOINT as string,
  S3_BUCKET: 'clozzy-media-test',
  S3_ACCESS_KEY: lab.S3_ACCESS_KEY as string,
  S3_SECRET_KEY: lab.S3_SECRET_KEY as string,
  SESSIONS_RATE_LIMIT: '10000', // D6
}
