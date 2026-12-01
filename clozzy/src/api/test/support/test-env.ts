import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'

const root = join(import.meta.dirname, '..', '..')
const file = existsSync(join(root, '.env')) ? '.env' : '.env.example'
/** Variáveis do ambiente vencem as do `.env` do lab. */
const lab = { ...parseEnv(readFileSync(join(root, file), 'utf8')), ...process.env }

function read(name: string): string {
  const value = lab[name]
  if (!value) throw new Error(`${name} ausente no ambiente de teste`)
  return value
}

export function databaseUrl(name: string): string {
  const url = new URL(read('DATABASE_URL'))
  url.pathname = `/${name}`
  return url.toString()
}

/** Banco e bucket separados: os testes não tocam nos dados do lab. */
export const testEnv = {
  PORT: '3000',
  WEB_ORIGIN: lab.WEB_ORIGIN || 'http://localhost:5173',
  TRUST_PROXY: 'false',
  LOG_LEVEL: 'silent',
  DATABASE_URL: databaseUrl('clozzy_test'),
  BADGE_SECRET: 'segredo-do-cracha-so-para-testes-0123456789',
  JWT_SECRET: 'segredo-do-jwt-so-para-testes-9876543210ab',
  JWT_ACCESS_TTL: '15m',
  JWT_DEVICE_TTL: '400d',
  S3_ENDPOINT: read('S3_ENDPOINT'),
  S3_PUBLIC_ENDPOINT: read('S3_ENDPOINT'),
  S3_BUCKET: 'clozzy-media-test',
  S3_ACCESS_KEY: read('S3_ACCESS_KEY'),
  S3_SECRET_KEY: read('S3_SECRET_KEY'),
  // D6: os limites têm teste próprio (limites.e2e-spec.ts)
  GLOBAL_RATE_LIMIT: '10000',
  SESSIONS_RATE_LIMIT: '10000',
  BADGE_RATE_LIMIT: '10000',
  RANDOM_CALL_ENABLED: 'true',
  RANDOM_CALL_ICE_POLICY: 'all',
  NEARBY_CALL_ENABLED: 'true',
  CALL_LIKE_ENABLED: 'true',
  TURN_HOST: 'turn.test',
  TURN_SECRET: 'segredo-do-turn-so-para-testes-0123456789',
}
