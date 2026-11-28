import type { AccountDto } from '../../src/accounts/account.dto'
import type { SessionResponseDto } from '../../src/sessions/dto/session-response.dto'
import { photo, startApp, storedKeys, unauthorized, type Api } from '../support/api'

describe('F05 sair, desativar e excluir', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  const rows = <T>(sql: string, accountId: string) => api.db.query<T[]>(sql, [accountId])
  const sessions = (accountId: string) =>
    rows<{ client_uuid_hash: Buffer | null; revoked_at: Date | null; ip: string | null }>(
      `select s.* from clozzy.sessions s join clozzy.accounts a on a.id = s.account_id where a.public_id = $1`,
      accountId,
    )

  const expectRevoked = async (auth: Record<string, string>) => {
    const res = await api.http().get('/v1/me').set(auth).expect(401)
    expect(res.body).toEqual(unauthorized)
  }

  const reopen = async (clientUuid: string) =>
    (await api.openSession(clientUuid).expect(200)).body as SessionResponseDto

  it('sair revoga só a sessão atual e o UUID reabre a mesma conta', async () => {
    const device = await api.signUp()
    const other = await api.signUp()

    await api.http().delete('/v1/sessions/current').set(device.auth).expect(204)

    await expectRevoked(device.auth)
    await api.http().delete('/v1/sessions/current').set(device.auth).expect(401)
    await api.getMe(other.auth)
    const back = await reopen(device.clientUuid)
    expect(back).toMatchObject({ created: false, account: { id: device.account.id } })
    // o token antigo continua morto mesmo com sessão nova
    await expectRevoked(device.auth)
  })

  it('desativar revoga as sessões e mantém o vínculo', async () => {
    const device = await api.signUp()

    await api.http().post('/v1/me/deactivate').set(device.auth).expect(204)

    await expectRevoked(device.auth)
    const all = await sessions(device.account.id)
    expect(all.every((s) => s.revoked_at && s.client_uuid_hash)).toBe(true)
  })

  it('excluir apaga PII e foto, desvincula o UUID e cria conta nova depois', async () => {
    const device = await api.signUp()
    await api.http().delete('/v1/sessions/current').set(device.auth).expect(204)
    const second = await reopen(device.clientUuid) // duas sessões: uma revogada, uma ativa
    const auth = { Authorization: `Bearer ${second.accessToken}` }
    const { avatar } = (await api.upload(auth, await photo()).expect(200)).body as AccountDto
    await api.db.query(`update clozzy.accounts set handle = $2, display_name = 'Nome' where public_id = $1`, [
      device.account.id,
      `h_${device.account.id.slice(-12)}`,
    ])

    await api.http().delete('/v1/me').set(auth).expect(204)

    await expectRevoked(auth)
    expect((await fetch(avatar!.url)).status).toBe(404)
    await expect(storedKeys(device.account.id)).resolves.toEqual([])
    const [account] = await rows<Record<string, unknown>>(
      `select * from clozzy.accounts where public_id = $1`,
      device.account.id,
    )
    expect(account).toMatchObject({ status: 'deleted', handle: null, display_name: null, avatar_asset_id: null })
    expect(account?.deleted_at).toBeTruthy()
    const all = await sessions(device.account.id)
    expect(all).toHaveLength(2)
    expect(all.every((s) => s.revoked_at && s.client_uuid_hash === null && s.ip)).toBe(true)

    const fresh = await reopen(device.clientUuid)
    expect(fresh.created).toBe(true)
    expect(fresh.account.id).not.toBe(device.account.id)
  })
})
