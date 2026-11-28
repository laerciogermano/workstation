export type Env = {
  PORT: number
  WEB_ORIGIN: string
  TRUST_PROXY: boolean | number
  LOG_LEVEL: string
  DATABASE_URL: string
  JWT_SECRET: string
  S3_ENDPOINT: string
  S3_PUBLIC_ENDPOINT: string
  S3_REGION: string
  S3_BUCKET: string
  S3_ACCESS_KEY: string
  S3_SECRET_KEY: string
  SESSIONS_RATE_LIMIT: number
}

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']

export function validateEnv(raw: Record<string, unknown>): Record<string, unknown> & Env {
  const read = (name: string, fallback = '') => {
    const value = raw[name]
    return typeof value === 'string' && value !== '' ? value : fallback
  }
  const required = (name: string) => {
    const value = read(name)
    if (!value) throw new Error(`${name} é obrigatória`)
    return value
  }
  const httpUrl = (name: string, value: string) => {
    if (!URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol)) throw new Error(`${name} deve ser uma URL http(s)`)
    return value
  }

  const port = Number(read('PORT', '3000'))
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida')

  const origin = read('WEB_ORIGIN', 'http://localhost:5173')
  if (!URL.canParse(origin) || new URL(origin).origin !== origin) {
    throw new Error('WEB_ORIGIN deve ser uma origem, sem caminho nem barra final')
  }

  const proxy = read('TRUST_PROXY', 'false')
  if (!/^(true|false|[1-9]\d*)$/.test(proxy)) {
    throw new Error('TRUST_PROXY deve ser true, false ou o número de proxies')
  }

  const level = read('LOG_LEVEL', 'info')
  if (!LOG_LEVELS.includes(level)) throw new Error('LOG_LEVEL inválido')

  const secret = required('JWT_SECRET')
  if (Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET precisa de pelo menos 32 bytes')

  const rateLimit = Number(read('SESSIONS_RATE_LIMIT', '10'))
  if (!Number.isInteger(rateLimit) || rateLimit < 1) throw new Error('SESSIONS_RATE_LIMIT inválido')

  const endpoint = httpUrl('S3_ENDPOINT', read('S3_ENDPOINT', 'http://localhost:9000'))

  return {
    ...raw,
    PORT: port,
    WEB_ORIGIN: origin,
    TRUST_PROXY: proxy === 'true' || (proxy === 'false' ? false : Number(proxy)),
    LOG_LEVEL: level,
    DATABASE_URL: required('DATABASE_URL'),
    JWT_SECRET: secret,
    S3_ENDPOINT: endpoint,
    S3_PUBLIC_ENDPOINT: httpUrl('S3_PUBLIC_ENDPOINT', read('S3_PUBLIC_ENDPOINT', endpoint)),
    S3_REGION: read('S3_REGION', 'us-east-1'),
    S3_BUCKET: read('S3_BUCKET', 'clozzy-media'),
    S3_ACCESS_KEY: required('S3_ACCESS_KEY'),
    S3_SECRET_KEY: required('S3_SECRET_KEY'),
    SESSIONS_RATE_LIMIT: rateLimit,
  }
}
