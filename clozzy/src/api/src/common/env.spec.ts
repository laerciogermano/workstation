import { describe, expect, it } from 'vitest'
import { validateEnv } from './env.js'

const base = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  BADGE_SECRET: 'b'.repeat(32),
  JWT_SECRET: 'j'.repeat(32),
  S3_ACCESS_KEY: 'key',
  S3_SECRET_KEY: 'secret',
}

describe('validateEnv', () => {
  it('aplica os padrões do lab', () => {
    expect(validateEnv(base)).toMatchObject({
      PORT: 3000,
      WEB_ORIGIN: 'http://localhost:5173',
      TRUST_PROXY: false,
      LOG_LEVEL: 'info',
      JWT_ACCESS_TTL: 900,
      JWT_DEVICE_TTL: 400 * 86_400,
      S3_ENDPOINT: 'http://localhost:9000',
      S3_PUBLIC_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'clozzy-media',
      GLOBAL_RATE_LIMIT: 100,
      SESSIONS_RATE_LIMIT: 10,
      BADGE_RATE_LIMIT: 5,
    })
  })

  it('S3_PUBLIC_ENDPOINT segue o S3_ENDPOINT quando vazio', () => {
    expect(validateEnv({ ...base, S3_ENDPOINT: 'http://minio:9000' }).S3_PUBLIC_ENDPOINT).toBe('http://minio:9000')
  })

  it.each([
    ['true', true],
    ['false', false],
    ['2', 2],
  ])('TRUST_PROXY=%s', (value, expected) => {
    expect(validateEnv({ ...base, TRUST_PROXY: value }).TRUST_PROXY).toBe(expected)
  })

  it.each(['DATABASE_URL', 'BADGE_SECRET', 'JWT_SECRET', 'S3_ACCESS_KEY', 'S3_SECRET_KEY'])('exige %s', (name) => {
    expect(() => validateEnv({ ...base, [name]: '' })).toThrow(name)
  })

  it('recusa segredos iguais', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: base.BADGE_SECRET })).toThrow('diferente')
  })

  it.each([
    { PORT: 'abc' },
    { PORT: '70000' },
    { WEB_ORIGIN: 'http://localhost:5173/' },
    { WEB_ORIGIN: '*' },
    { TRUST_PROXY: 'sim' },
    { LOG_LEVEL: 'alto' },
    { JWT_SECRET: 'curto' },
    { BADGE_SECRET: 'curto' },
    { JWT_ACCESS_TTL: '15' },
    { JWT_DEVICE_TTL: '0d' },
    { S3_ENDPOINT: 'localhost:9000' },
    { SESSIONS_RATE_LIMIT: '0' },
  ])('recusa %o', (raw) => {
    expect(() => validateEnv({ ...base, ...raw })).toThrow()
  })
})
