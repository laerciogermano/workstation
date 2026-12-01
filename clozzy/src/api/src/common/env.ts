export type Env = {
  PORT: number
  WEB_ORIGIN: string
  TRUST_PROXY: boolean | number
  LOG_LEVEL: string
  DATABASE_URL: string
  BADGE_SECRET: string
  JWT_SECRET: string
  /** segundos */
  JWT_ACCESS_TTL: number
  /** segundos */
  JWT_DEVICE_TTL: number
  S3_ENDPOINT: string
  S3_PUBLIC_ENDPOINT: string
  S3_REGION: string
  S3_BUCKET: string
  S3_ACCESS_KEY: string
  S3_SECRET_KEY: string
  GLOBAL_RATE_LIMIT: number
  SESSIONS_RATE_LIMIT: number
  BADGE_RATE_LIMIT: number
  RANDOM_CALL_ENABLED: boolean
  RANDOM_CALL_ICE_POLICY: IcePolicy
  /** fila Pessoas próximas (EP03) */
  NEARBY_CALL_ENABLED: boolean
  /** botão Curtir na chamada (EP05) */
  CALL_LIKE_ENABLED: boolean
  /** vazio = sem STUN/TURN (só no lab, na mesma rede) */
  TURN_HOST: string
  TURN_SECRET: string
}

export type IcePolicy = 'all' | 'relay'

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']
const MIN_SECRET_BYTES = 32
const SECONDS_BY_UNIT: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86_400 }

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
    if (!URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol)) {
      throw new Error(`${name} deve ser uma URL http(s)`)
    }
    return value
  }
  const positiveInteger = (name: string, fallback: number) => {
    const value = Number(read(name, String(fallback)))
    if (!Number.isInteger(value) || value < 1) throw new Error(`${name} inválido`)
    return value
  }
  const secret = (name: string) => {
    const value = required(name)
    if (Buffer.byteLength(value) < MIN_SECRET_BYTES) {
      throw new Error(`${name} precisa de pelo menos ${MIN_SECRET_BYTES} bytes`)
    }
    return value
  }
  /** desligado por padrão */
  const flag = (name: string) => {
    const value = read(name, 'false')
    if (value !== 'true' && value !== 'false') throw new Error(`${name} deve ser true ou false`)
    return value === 'true'
  }
  const duration = (name: string, fallback: string) => {
    const [, amount, unit] = /^([1-9]\d*)([smhd])$/.exec(read(name, fallback)) ?? []
    const factor = SECONDS_BY_UNIT[unit ?? '']
    if (!amount || !factor) throw new Error(`${name} deve ser um prazo como 15m ou 400d`)
    return Number(amount) * factor
  }

  const port = positiveInteger('PORT', 3000)
  if (port > 65_535) throw new Error('PORT inválido')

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

  const badgeSecret = secret('BADGE_SECRET')
  const jwtSecret = secret('JWT_SECRET')
  if (badgeSecret === jwtSecret) throw new Error('JWT_SECRET deve ser diferente de BADGE_SECRET')

  const endpoint = httpUrl('S3_ENDPOINT', read('S3_ENDPOINT', 'http://localhost:9000'))

  // abrir ao público exige aferição de idade e análise das denúncias
  const randomCall = flag('RANDOM_CALL_ENABLED')

  const icePolicy = read('RANDOM_CALL_ICE_POLICY', 'all')
  if (icePolicy !== 'all' && icePolicy !== 'relay') throw new Error('RANDOM_CALL_ICE_POLICY deve ser all ou relay')

  const turnHost = read('TURN_HOST')
  if (turnHost && !/^[a-z0-9.-]+$/i.test(turnHost)) throw new Error('TURN_HOST deve ser só o nome ou o IP')
  const turnSecret = turnHost || read('TURN_SECRET') ? secret('TURN_SECRET') : ''
  if (turnSecret && !turnHost) throw new Error('TURN_HOST é obrigatória com TURN_SECRET')
  if (icePolicy === 'relay' && !turnHost) throw new Error('RANDOM_CALL_ICE_POLICY=relay exige TURN_HOST')

  return {
    ...raw,
    PORT: port,
    WEB_ORIGIN: origin,
    TRUST_PROXY: proxy === 'true' || (proxy === 'false' ? false : Number(proxy)),
    LOG_LEVEL: level,
    DATABASE_URL: required('DATABASE_URL'),
    BADGE_SECRET: badgeSecret,
    JWT_SECRET: jwtSecret,
    JWT_ACCESS_TTL: duration('JWT_ACCESS_TTL', '15m'),
    JWT_DEVICE_TTL: duration('JWT_DEVICE_TTL', '400d'),
    S3_ENDPOINT: endpoint,
    S3_PUBLIC_ENDPOINT: httpUrl('S3_PUBLIC_ENDPOINT', read('S3_PUBLIC_ENDPOINT', endpoint)),
    S3_REGION: read('S3_REGION', 'us-east-1'),
    S3_BUCKET: read('S3_BUCKET', 'clozzy-media'),
    S3_ACCESS_KEY: required('S3_ACCESS_KEY'),
    S3_SECRET_KEY: required('S3_SECRET_KEY'),
    GLOBAL_RATE_LIMIT: positiveInteger('GLOBAL_RATE_LIMIT', 100),
    SESSIONS_RATE_LIMIT: positiveInteger('SESSIONS_RATE_LIMIT', 10),
    BADGE_RATE_LIMIT: positiveInteger('BADGE_RATE_LIMIT', 5),
    RANDOM_CALL_ENABLED: randomCall,
    RANDOM_CALL_ICE_POLICY: icePolicy,
    NEARBY_CALL_ENABLED: flag('NEARBY_CALL_ENABLED'),
    CALL_LIKE_ENABLED: flag('CALL_LIKE_ENABLED'),
    TURN_HOST: turnHost,
    TURN_SECRET: turnSecret,
  }
}
