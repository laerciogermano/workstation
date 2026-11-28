import { getOptionsToken } from '@nestjs/throttler'
import { randomUUID } from 'node:crypto'
import { startApp, type Api } from '../support/api'

describe('EP01 limite de sessões', () => {
  let api: Api
  beforeAll(async () => {
    api = await startApp((builder) =>
      builder.overrideProvider(getOptionsToken()).useValue({ throttlers: [{ ttl: 60_000, limit: 2 }] }),
    )
  })
  afterAll(() => api.close())

  it('429 rate_limited no POST /sessions; as demais rotas seguem livres', async () => {
    const device = await api.signUp()
    await api.openSession(randomUUID()).expect(200)

    const res = await api.openSession(randomUUID()).expect(429)
    expect(res.body).toEqual({
      error: { code: 'rate_limited', message: 'Muitas tentativas. Aguarde um instante.' },
    })
    // sem TRUST_PROXY, o header não troca o IP
    await api.openSession(randomUUID()).set('X-Forwarded-For', '203.0.113.9').expect(429)
    for (let i = 0; i < 3; i++) await api.getMe(device.auth)
  })
})
