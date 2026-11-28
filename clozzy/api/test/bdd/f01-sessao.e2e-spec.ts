import { createHash, randomUUID } from 'node:crypto'
import type { SessionResponseDto } from '../../src/sessions/dto/session-response.dto'
import { startApp, type Api } from '../support/api'

describe('F01 sessão UUID', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  const open = async (clientUuid: string, reactivate?: boolean) =>
    (await api.openSession(clientUuid, reactivate).expect(200)).body as SessionResponseDto

  const sessionRows = (accountId: string) =>
    api.db.query<{ client_uuid_hash: Buffer; revoked_at: Date | null; ip: string }[]>(
      `select s.* from clozzy.sessions s join clozzy.accounts a on a.id = s.account_id
       where a.public_id = $1 order by s.id`,
      [accountId],
    )

  it('UUID novo cria conta e JWT', async () => {
    const clientUuid = randomUUID()
    const body = await open(clientUuid)

    expect(body).toMatchObject({ created: true, tokenType: 'Bearer', expiresIn: 2592000 })
    expect(body.account).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{14}7/) as unknown, // uuidv7
      handle: null,
      displayName: null,
      status: 'active',
      avatar: null,
      createdAt: expect.any(String) as unknown,
    })
    expect(Object.keys(body.session).sort()).toEqual(['createdAt', 'id', 'lastSeenAt'])
    expect(JSON.stringify(body)).not.toContain(clientUuid)

    const [row] = await sessionRows(body.account.id)
    expect(row?.client_uuid_hash).toEqual(createHash('sha256').update(clientUuid).digest())
    expect(row?.ip).toBeTruthy()
  })

  it('UUID conhecido reusa a conta e a sessão ativa', async () => {
    const clientUuid = randomUUID()
    const first = await open(clientUuid)
    const again = await open(clientUuid.toUpperCase())

    expect(again).toMatchObject({ created: false, account: { id: first.account.id }, session: { id: first.session.id } })
    expect(Date.parse(again.session.lastSeenAt)).toBeGreaterThan(Date.parse(first.session.lastSeenAt))
  })

  it('conta desativada: 403, e reactivate volta à mesma conta', async () => {
    const device = await api.signUp()
    await api.http().post('/v1/me/deactivate').set(device.auth).expect(204)

    const denied = await api.openSession(device.clientUuid, false).expect(403)
    expect(denied.body).toEqual({ error: { code: 'account_deactivated', message: 'Conta desativada.' } })
    await api.openSession(device.clientUuid).expect(403)

    const back = await open(device.clientUuid, true)
    expect(back).toMatchObject({ created: false, account: { id: device.account.id, status: 'active' } })
    expect(back.session.id).not.toBe(device.session.id)
  })

  it.each([
    {},
    { clientUuid: 'abc' },
    { clientUuid: '0199f000-0000-7000-8000-000000000001' }, // não é v4
    { clientUuid: '550e8400-e29b-41d4-a716-446655440000', reactivate: 'true' },
    { clientUuid: '550e8400-e29b-41d4-a716-446655440000', reactivate: null },
    { clientUuid: '550e8400-e29b-41d4-a716-446655440000', extra: 1 },
  ])('recusa %o sem repetir o UUID', async (body) => {
    const res = await api.http().post('/v1/sessions').send(body).expect(400)
    expect(res.body).toMatchObject({ error: { code: 'validation_error' } })
    expect(res.text).not.toContain('550e8400')
  })

  it('requests simultâneos com UUID novo criam uma conta só', async () => {
    const clientUuid = randomUUID()
    const bodies = await Promise.all(Array.from({ length: 8 }, () => open(clientUuid)))

    expect(new Set(bodies.map((b) => b.account.id)).size).toBe(1)
    expect(bodies.filter((b) => b.created)).toHaveLength(1)
    await expect(sessionRows(bodies[0]!.account.id)).resolves.toHaveLength(1)
  })

  it('requests simultâneos após sair criam uma sessão só', async () => {
    const device = await api.signUp()
    await api.http().delete('/v1/sessions/current').set(device.auth).expect(204)

    const bodies = await Promise.all(Array.from({ length: 8 }, () => open(device.clientUuid)))

    expect(new Set(bodies.map((b) => b.session.id)).size).toBe(1)
    await expect(sessionRows(device.account.id)).resolves.toHaveLength(2)
  })

  it('abrir durante o desativar não deixa o aparelho travado', async () => {
    for (let round = 0; round < 5; round++) {
      const device = await api.signUp()
      const results = await Promise.all([
        api.http().post('/v1/me/deactivate').set(device.auth),
        ...Array.from({ length: 4 }, () => api.openSession(device.clientUuid)),
      ])
      expect(results[0]?.status).toBe(204)
      for (const res of results.slice(1)) expect([200, 401, 403]).toContain(res.status)
      await expect(open(device.clientUuid, true)).resolves.toMatchObject({ account: { id: device.account.id } })
    }
  })
})
