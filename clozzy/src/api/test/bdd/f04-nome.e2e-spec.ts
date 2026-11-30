import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startApp, type Api } from '../support/api.js'

describe('F04 · alterar nome', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  const rename = (auth: { Authorization: string }, body: object) => api.http().patch('/v1/me').set(auth).send(body)

  it('Cenário: salvar o nome — apara as pontas', async () => {
    const device = await api.signUp()
    const res = await rename(device.auth, { displayName: '  Lara  ' }).expect(200)
    expect(res.body).toMatchObject({ id: device.account.id, displayName: 'Lara' })
    await expect(api.getMe(device.auth)).resolves.toMatchObject({ displayName: 'Lara' })
  })

  it.each(['', '   ', null])('Cenário: ficar sem nome — %o grava null', async (displayName) => {
    const device = await api.signUp()
    await rename(device.auth, { displayName: 'Lara' }).expect(200)
    const res = await rename(device.auth, { displayName }).expect(200)
    expect(res.body).toMatchObject({ displayName: null })
  })

  it('aceita 30 caracteres, inclusive emoji', async () => {
    const device = await api.signUp()
    for (const displayName of ['a'.repeat(30), '🌸'.repeat(30)]) {
      await rename(device.auth, { displayName }).expect(200)
    }
  })

  it.each([
    {},
    { displayName: 'a'.repeat(31) },
    { displayName: 'a\u0007b' },
    { displayName: 'a\nb' },
    { displayName: 1 },
    { displayName: 'Lara', handle: 'lara' },
  ])('recusa %o', async (body) => {
    const device = await api.signUp()
    const res = await rename(device.auth, body).expect(400)
    expect(res.body).toMatchObject({ code: 'validation_error' })
  })
})
