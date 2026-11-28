// Só valida o que já é usado; cada task acrescenta as suas variáveis.
export type Env = {
  PORT: number
  WEB_ORIGIN: string
  TRUST_PROXY: boolean | number
  LOG_LEVEL: string
}

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']

export function validateEnv(raw: Record<string, unknown>): Record<string, unknown> & Env {
  const read = (name: string, fallback: string) => {
    const value = raw[name]
    return typeof value === 'string' && value !== '' ? value : fallback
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

  return {
    ...raw,
    PORT: port,
    WEB_ORIGIN: origin,
    TRUST_PROXY: proxy === 'true' || (proxy === 'false' ? false : Number(proxy)),
    LOG_LEVEL: level,
  }
}
