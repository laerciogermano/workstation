import { createHash } from 'node:crypto'
import { JwtService } from '@nestjs/jwt'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { SessionResponseDto } from '../../src/sessions/dto/session-response.dto.js'
import { bearer, startApp, type Api } from '../support/api.js'

const CODE = /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/

describe('F06 · F07 · crachá', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  const jwt = new JwtService()
  const did = (token: string) => jwt.decode<{ did: string }>(token).did

  it('F06: o código é estável, sem cache, e o banco guarda só o SHA-256', async () => {
    const device = await api.signUp()
    const res = await api.http().get('/v1/me/badge').set(device.auth).expect(200)
    const { code } = res.body as { code: string }

    expect(code).toMatch(CODE)
    expect(res.headers['cache-control']).toBe('no-store')
    await expect(api.badgeCode(device.auth)).resolves.toBe(code)
    const [row] = await api.db.query<{ badge_code_hash: Buffer }[]>(
      `select badge_code_hash from clozzy.accounts where public_id = $1`,
      [device.account.id],
    )
    expect(row?.badge_code_hash).toEqual(createHash('sha256').update(code.replaceAll('-', '')).digest())
  })

  it('Cenário: entrar pelo código — o aparelho passa à conta do crachá, com did novo', async () => {
    const owner = await api.signUp()
    const visitor = await api.signUp()
    const code = await api.badgeCode(owner.auth)

    const typed = code.replaceAll('-', '').toLowerCase()
    const res = await api.enterByBadge({ code: typed, deviceToken: visitor.deviceToken }).expect(200)
    const body = res.body as SessionResponseDto

    expect(body).toMatchObject({ created: false, account: { id: owner.account.id } })
    expect(did(body.deviceToken)).not.toBe(did(visitor.deviceToken))
    await expect(api.getMe(bearer(body.accessToken))).resolves.toMatchObject({ id: owner.account.id })
    // o aparelho do dono segue dentro; a sessão anterior do visitante caiu
    await api.getMe(owner.auth)
    await api.http().get('/v1/me').set(visitor.auth).expect(401)
    // o aparelho continua na conta do crachá
    await expect(api.enter({ deviceToken: body.deviceToken })).resolves.toMatchObject({
      account: { id: owner.account.id },
    })
    // a conta anterior não é apagada
    const [row] = await api.db.query<{ status: string }[]>(`select status from clozzy.accounts where public_id = $1`, [
      visitor.account.id,
    ])
    expect(row?.status).toBe('active')
  })

  it('entra sem token do aparelho', async () => {
    const owner = await api.signUp()
    const res = await api.enterByBadge({ code: await api.badgeCode(owner.auth) }).expect(200)
    expect(res.body).toMatchObject({ account: { id: owner.account.id } })
  })

  it('código inexistente ou de conta excluída: 400 invalid_badge_code', async () => {
    const gone = await api.signUp()
    const code = await api.badgeCode(gone.auth)
    await api.http().delete('/v1/me').set(gone.auth).expect(204)

    for (const attempt of ['0000-0000-0000-0000', code]) {
      const res = await api.enterByBadge({ code: attempt }).expect(400)
      expect(res.body).toMatchObject({ code: 'invalid_badge_code' })
    }
  })

  it('conta desativada: 403 sem reactivate; com ele, volta', async () => {
    const owner = await api.signUp()
    const code = await api.badgeCode(owner.auth)
    await api.http().post('/v1/me/deactivate').set(owner.auth).expect(204)

    const denied = await api.enterByBadge({ code }).expect(403)
    expect(denied.body).toMatchObject({ code: 'account_deactivated' })
    const back = await api.enterByBadge({ code, reactivate: true }).expect(200)
    expect(back.body).toMatchObject({ account: { id: owner.account.id, status: 'active' } })
  })

  it.each([{}, { code: '' }, { code: 1 }, { code: 'x'.repeat(65) }])('recusa %o', async (body) => {
    const res = await api.http().post('/v1/sessions/badge').send(body).expect(400)
    expect(res.body).toMatchObject({ code: 'validation_error' })
  })
})
