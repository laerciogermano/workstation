import { JwtService } from '@nestjs/jwt'
import { randomUUID } from 'node:crypto'
import { startApp, unauthorized, type Api } from '../support/api'
import { testEnv } from '../support/test-env'

describe('F02 hub e Guard', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  it('GET /me devolve a Account', async () => {
    const device = await api.signUp()
    await expect(api.getMe(device.auth)).resolves.toEqual(device.account)
  })

  it.each([
    ['get', '/v1/me'],
    ['delete', '/v1/me'],
    ['post', '/v1/me/deactivate'],
    ['post', '/v1/me/avatar'],
    ['delete', '/v1/me/avatar'],
    ['delete', '/v1/sessions/current'],
  ] as const)('%s %s exige Bearer', async (method, path) => {
    const res = await api.http()[method](path).expect(401)
    expect(res.body).toEqual(unauthorized)
  })

  it('recusa token adulterado, vencido, sem exp, sem assinatura ou de outra sessão', async () => {
    const device = await api.signUp()
    const claims = { sub: device.account.id, sid: device.session.id }
    const jwt = new JwtService()
    const sign = (payload: object, secret = testEnv.JWT_SECRET as string) => jwt.sign(payload, { secret })
    const now = Math.floor(Date.now() / 1000)
    const unsigned = [{ alg: 'none', typ: 'JWT' }, { ...claims, exp: now + 60 }]
      .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
      .join('.')

    const tokens = [
      'lixo',
      `${unsigned}.`,
      sign({ ...claims, exp: now + 60 }, 'outro-segredo-com-mais-de-32-bytes-123'),
      sign({ ...claims, exp: now - 60 }),
      sign(claims),
      sign({ ...claims, sub: randomUUID(), exp: now + 60 }),
      sign({ ...claims, sid: 'x', exp: now + 60 }),
    ]
    for (const token of tokens) {
      const res = await api.http().get('/v1/me').set('Authorization', `Bearer ${token}`).expect(401)
      expect(res.body).toEqual(unauthorized)
    }
    await api.http().get('/v1/me').set('Authorization', `Bearer ${sign({ ...claims, exp: now + 60 })}`).expect(200)
  })
})
