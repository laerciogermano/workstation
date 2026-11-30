import { randomUUID } from 'node:crypto'
import { JwtService } from '@nestjs/jwt'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { bearer, startApp, unauthorized, type Api } from '../support/api.js'
import { testEnv } from '../support/test-env.js'

describe('F02 · configurações e sessão', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  it('Cenário: abrir as Configurações — GET /me devolve a conta', async () => {
    const device = await api.signUp()
    await expect(api.getMe(device.auth)).resolves.toEqual(device.account)
  })

  it.each([
    ['get', '/v1/me'],
    ['patch', '/v1/me'],
    ['delete', '/v1/me'],
    ['post', '/v1/me/deactivate'],
    ['post', '/v1/me/avatar'],
    ['delete', '/v1/me/avatar'],
    ['get', '/v1/me/badge'],
    ['delete', '/v1/sessions/current'],
  ] as const)('%s %s exige sessão', async (method, path) => {
    const res = await api.http()[method](path).expect(401)
    expect(res.body).toEqual(unauthorized)
  })

  it('recusa token adulterado, vencido, sem exp, sem assinatura ou de outra conta', async () => {
    const device = await api.signUp()
    const claims = { sub: device.account.id, sid: device.session.id, typ: 'access' }
    const jwt = new JwtService()
    const sign = (payload: object, secret = testEnv.JWT_SECRET) => jwt.sign(payload, { secret })
    const exp = Math.floor(Date.now() / 1000) + 60
    const unsigned = [{ alg: 'none', typ: 'JWT' }, { ...claims, exp }]
      .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
      .join('.')

    const tokens = [
      'lixo',
      device.deviceToken,
      `${unsigned}.`,
      sign({ ...claims, exp }, 'outro-segredo-com-mais-de-32-bytes-123'),
      sign({ ...claims, exp: exp - 120 }),
      sign(claims),
      sign({ ...claims, sub: randomUUID(), exp }),
      sign({ ...claims, sid: randomUUID(), exp }),
      sign({ ...claims, sid: 'x', exp }),
    ]
    for (const token of tokens) {
      const res = await api.http().get('/v1/me').set(bearer(token)).expect(401)
      expect(res.body).toEqual(unauthorized)
    }
    await api.getMe(bearer(sign({ ...claims, exp })))
  })
})
