import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { AccountDto } from '../../src/accounts/account.dto.js'
import { bearer, photo, startApp, storedKeys, unauthorized, type Api, type Auth } from '../support/api.js'

describe('F08 · sair, desativar e excluir', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  const expectRevoked = async (auth: Auth) => {
    const res = await api.http().get('/v1/me').set(auth).expect(401)
    expect(res.body).toEqual(unauthorized)
  }

  it('Cenário: sair deste aparelho — revoga só a sessão atual e o aparelho volta à mesma conta', async () => {
    const device = await api.signUp()
    const other = await api.signUp()

    await api.http().delete('/v1/sessions/current').set(device.auth).expect(204)

    await expectRevoked(device.auth)
    await api.http().delete('/v1/sessions/current').set(device.auth).expect(401)
    await api.getMe(other.auth)
    const back = await api.enter({ deviceToken: device.deviceToken })
    expect(back).toMatchObject({ created: false, account: { id: device.account.id } })
    // o token antigo continua morto mesmo com sessão nova
    await expectRevoked(device.auth)
  })

  it('Cenário: desativar a conta — revoga todas as sessões e mantém o vínculo', async () => {
    const device = await api.signUp()
    const second = await api.enterByBadge({ code: await api.badgeCode(device.auth) }).expect(200)

    await api.http().post('/v1/me/deactivate').set(device.auth).expect(204)

    await expectRevoked(device.auth)
    await expectRevoked(bearer((second.body as { accessToken: string }).accessToken))
    const all = await api.sessionRows(device.account.id)
    expect(all).toHaveLength(2)
    expect(all.every((row) => row.revoked_at && row.device_id)).toBe(true)
  })

  it('Cenário: excluir a conta — apaga dados e foto, desvincula o aparelho e depois nasce conta nova', async () => {
    const device = await api.signUp()
    await api.http().delete('/v1/sessions/current').set(device.auth).expect(204)
    const second = await api.enter({ deviceToken: device.deviceToken })
    const auth = bearer(second.accessToken)
    const { avatar } = (await api.upload(auth, await photo()).expect(200)).body as AccountDto
    await api.db.query(`update clozzy.accounts set handle = $2, display_name = 'Nome' where public_id = $1`, [
      device.account.id,
      `h_${device.account.id.slice(-12)}`,
    ])

    await api.http().delete('/v1/me').set(auth).expect(204)

    await expectRevoked(auth)
    expect((await fetch(avatar?.url ?? '')).status).toBe(404)
    await expect(storedKeys(device.account.id)).resolves.toEqual([])
    const [account] = await api.db.query<Record<string, unknown>[]>(
      `select * from clozzy.accounts where public_id = $1`,
      [device.account.id],
    )
    expect(account).toMatchObject({
      status: 'deleted',
      handle: null,
      display_name: null,
      avatar_asset_id: null,
      badge_code_hash: null,
    })
    expect(account?.deleted_at).toBeTruthy()
    const all = await api.sessionRows(device.account.id)
    expect(all).toHaveLength(2)
    expect(all.every((row) => row.revoked_at && row.device_id === null && row.ip)).toBe(true)

    const fresh = await api.enter({ deviceToken: second.deviceToken })
    expect(fresh.created).toBe(true)
    expect(fresh.account.id).not.toBe(device.account.id)
  })
})
