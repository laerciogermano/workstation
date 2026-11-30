import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { startApp, type Api } from '../support/api.js'

// o ConfigModule lê o ambiente na carga do módulo: estes limites entram antes dos imports
vi.hoisted(() => {
  Object.assign(process.env, { GLOBAL_RATE_LIMIT: '4', SESSIONS_RATE_LIMIT: '2', BADGE_RATE_LIMIT: '1' })
})

describe('D6 · limites por minuto e IP', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  const limited = { type: 'about:blank', title: 'Too Many Requests', status: 429, code: 'rate_limited' }

  it('limita sessões e crachá separado das demais rotas', async () => {
    const device = await api.signUp()
    await api.openSession().expect(200)

    const res = await api.openSession().expect(429)
    expect(res.body).toEqual(limited)
    // sem TRUST_PROXY, o cabeçalho não troca o IP
    await api.openSession().set('X-Forwarded-For', '203.0.113.9').expect(429)

    await api.enterByBadge({ code: 'x' }).expect(400)
    await api.enterByBadge({ code: 'x' }).expect(429)

    for (let i = 0; i < 4; i++) await api.getMe(device.auth)
    await api.http().get('/v1/me').set(device.auth).expect(429)
    await api.http().get('/health/live').expect(200)
  })
})
