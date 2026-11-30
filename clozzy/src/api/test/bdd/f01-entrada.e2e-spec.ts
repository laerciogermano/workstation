import { JwtService } from '@nestjs/jwt'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { SessionResponseDto } from '../../src/sessions/dto/session-response.dto.js'
import { startApp, type Api } from '../support/api.js'
import { testEnv } from '../support/test-env.js'

describe('F01 · entrada', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  const jwt = new JwtService()
  const claims = (token: string) => jwt.decode<Record<string, string>>(token)

  it('Cenário: entrar sem cadastro — o aparelho novo ganha uma conta', async () => {
    const res = await api.openSession().expect(200)
    const body = res.body as SessionResponseDto

    expect(res.headers['cache-control']).toBe('no-store')
    expect(body.created).toBe(true)
    expect(body.account).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{14}7/) as unknown, // uuidv7
      handle: null,
      displayName: null,
      status: 'active',
      avatar: null,
      createdAt: expect.any(String) as unknown,
    })
    expect(Object.keys(body.session).sort()).toEqual(['createdAt', 'expiresAt', 'id', 'lastSeenAt'])
    const days = (Date.parse(body.session.expiresAt) - Date.parse(body.session.createdAt)) / 86_400_000
    expect(days).toBeCloseTo(30)
    expect(claims(body.accessToken)).toMatchObject({ sub: body.account.id, sid: body.session.id, typ: 'access' })
    expect(claims(body.deviceToken)).toMatchObject({ sub: body.account.id, typ: 'device' })

    const [row] = await api.sessionRows(body.account.id)
    expect(row?.device_id).toBe(claims(body.deviceToken).did)
    expect(row?.ip).toBeTruthy()
  })

  it('RN-03: o mesmo aparelho volta à mesma conta e renova a sessão', async () => {
    const first = await api.enter()
    const again = await api.enter({ deviceToken: first.deviceToken })

    expect(again).toMatchObject({ created: false, account: { id: first.account.id }, session: { id: first.session.id } })
    expect(Date.parse(again.session.lastSeenAt)).toBeGreaterThan(Date.parse(first.session.lastSeenAt))
    expect(claims(again.deviceToken).did).toBe(claims(first.deviceToken).did)
    await expect(api.sessionRows(first.account.id)).resolves.toHaveLength(1)
  })

  it('sessão vencida: outra sessão na mesma conta', async () => {
    const first = await api.enter()
    await api.db.query(`update clozzy.sessions set expires_at = now() - interval '1 s' where public_id = $1`, [
      first.session.id,
    ])
    await api.http().get('/v1/me').set({ Authorization: `Bearer ${first.accessToken}` }).expect(401)

    const again = await api.enter({ deviceToken: first.deviceToken })
    expect(again.account.id).toBe(first.account.id)
    expect(again.session.id).not.toBe(first.session.id)
  })

  it('token do aparelho inválido ou desconhecido cria outra conta', async () => {
    const first = await api.enter()
    const { sub, did } = claims(first.deviceToken)
    const exp = Math.floor(Date.now() / 1000) + 60
    const tokens = [
      'lixo',
      first.accessToken,
      jwt.sign({ sub, did, typ: 'device', exp }, { secret: 'outro-segredo-com-mais-de-32-bytes-123' }),
      jwt.sign({ sub, did, typ: 'device', exp: exp - 120 }, { secret: testEnv.JWT_SECRET }),
      jwt.sign({ sub, did: crypto.randomUUID(), typ: 'device', exp }, { secret: testEnv.JWT_SECRET }),
    ]
    for (const deviceToken of tokens) {
      const body = await api.enter({ deviceToken })
      expect(body.created).toBe(true)
      expect(body.account.id).not.toBe(first.account.id)
    }
  })

  it('conta desativada: 403, e reactivate volta à mesma conta', async () => {
    const device = await api.signUp()
    await api.http().post('/v1/me/deactivate').set(device.auth).expect(204)

    for (const reactivate of [false, undefined]) {
      const denied = await api.openSession({ deviceToken: device.deviceToken, reactivate }).expect(403)
      expect(denied.body).toEqual({ type: 'about:blank', title: 'Forbidden', status: 403, code: 'account_deactivated' })
    }

    const back = await api.enter({ deviceToken: device.deviceToken, reactivate: true })
    expect(back).toMatchObject({ created: false, account: { id: device.account.id, status: 'active' } })
    expect(back.session.id).not.toBe(device.session.id)
  })

  it.each([
    { deviceToken: 1 },
    { deviceToken: null },
    { deviceToken: 'x'.repeat(2049) },
    { reactivate: 'true' },
    { reactivate: null },
    { extra: 1 },
  ])('recusa %o', async (body) => {
    const res = await api.http().post('/v1/sessions').send(body).expect(400)
    expect(res.body).toMatchObject({ code: 'validation_error' })
  })

  it('aceita a chamada sem corpo', async () => {
    await api.http().post('/v1/sessions').expect(200)
  })

  it('entradas simultâneas após sair criam uma sessão só', async () => {
    const device = await api.signUp()
    await api.http().delete('/v1/sessions/current').set(device.auth).expect(204)

    const bodies = await Promise.all(Array.from({ length: 8 }, () => api.enter({ deviceToken: device.deviceToken })))

    expect(new Set(bodies.map((body) => body.session.id)).size).toBe(1)
    await expect(api.sessionRows(device.account.id)).resolves.toHaveLength(2)
  })

  it('entrar durante o desativar não trava o aparelho', async () => {
    for (let round = 0; round < 5; round++) {
      const device = await api.signUp()
      const results = await Promise.all([
        api.http().post('/v1/me/deactivate').set(device.auth),
        ...Array.from({ length: 4 }, () => api.openSession({ deviceToken: device.deviceToken })),
      ])
      expect(results[0]?.status).toBe(204)
      for (const res of results.slice(1)) expect([200, 403]).toContain(res.status)
      await expect(api.enter({ deviceToken: device.deviceToken, reactivate: true })).resolves.toMatchObject({
        account: { id: device.account.id },
      })
    }
  })
})
