import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { AccountDto } from '../../src/accounts/account.dto.js'
import { photo, startApp, storedKeys, type Api } from '../support/api.js'
import { testEnv } from '../support/test-env.js'

const MAX = 5 * 1024 * 1024

describe('F03 · foto de perfil', () => {
  let api: Api
  beforeAll(async () => (api = await startApp()))
  afterAll(() => api.close())

  /** Bytes depois do fim do JPEG são ignorados: serve para acertar o tamanho. */
  const sized = async (bytes: number) => {
    const jpeg = await photo()
    return Buffer.concat([jpeg, Buffer.alloc(bytes - jpeg.length)])
  }

  const assets = (accountId: string) =>
    api.db.query<{ deleted_at: Date | null; mime_type: string }[]>(
      `select m.* from clozzy.media_assets m join clozzy.accounts a on a.id = m.account_id
       where a.public_id = $1 order by m.id`,
      [accountId],
    )

  it('Cenário: salvar a foto — WebP 512² sem EXIF, em bucket privado com CORS só para a web', async () => {
    const device = await api.signUp()
    const withExif = await sharp(await photo()).withExif({ IFD0: { Copyright: 'segredo' } }).jpeg().toBuffer()

    const account = (await api.upload(device.auth, withExif).expect(200)).body as AccountDto
    const url = account.avatar?.url ?? ''
    expect(new URL(url).searchParams.get('X-Amz-Expires')).toBe('3600')

    const image = await fetch(url, { headers: { Origin: testEnv.WEB_ORIGIN } })
    expect(image.status).toBe(200)
    expect(image.headers.get('content-type')).toBe('image/webp')
    expect(image.headers.get('access-control-allow-origin')).toBe(testEnv.WEB_ORIGIN)
    const meta = await sharp(Buffer.from(await image.arrayBuffer())).metadata()
    expect(meta).toMatchObject({ format: 'webp', width: 512, height: 512 })
    expect(meta.exif).toBeUndefined()

    const foreign = await fetch(url, { headers: { Origin: 'http://evil.test' } })
    expect(foreign.headers.get('access-control-allow-origin')).toBeNull()
    expect((await fetch(url.split('?')[0] ?? '')).status).toBe(403)
    expect((await api.getMe(device.auth)).avatar?.id).toBe(account.avatar?.id)
  })

  it('Cenário: remover a foto — trocar apaga a anterior; remover é idempotente', async () => {
    const device = await api.signUp()
    const first = (await api.upload(device.auth, await photo('png')).expect(200)).body as AccountDto
    const second = (await api.upload(device.auth, await photo('webp')).expect(200)).body as AccountDto

    expect(second.avatar?.id).not.toBe(first.avatar?.id)
    expect((await fetch(first.avatar?.url ?? '')).status).toBe(404)
    await expect(storedKeys(device.account.id)).resolves.toHaveLength(1)

    for (let i = 0; i < 2; i++) {
      const res = await api.http().delete('/v1/me/avatar').set(device.auth).expect(200)
      expect(res.body).toMatchObject({ id: device.account.id, avatar: null })
    }
    expect((await fetch(second.avatar?.url ?? '')).status).toBe(404)
    await expect(storedKeys(device.account.id)).resolves.toEqual([])
    const rows = await assets(device.account.id)
    expect(rows).toHaveLength(2)
    expect(rows.every((row) => row.deleted_at && row.mime_type === 'image/webp')).toBe(true)
  })

  it('aceita exatamente 5 MiB e recusa 1 byte a mais com 413', async () => {
    const device = await api.signUp()
    await api.upload(device.auth, await sized(MAX)).expect(200)
    const res = await api.upload(device.auth, await sized(MAX + 1)).expect(413)
    expect(res.body).toMatchObject({ code: 'payload_too_large' })
  })

  it('confere o conteúdo, não o cabeçalho: 415', async () => {
    const device = await api.signUp()
    const gif = await sharp(await photo()).gif().toBuffer()
    for (const data of [gif, Buffer.from('isto não é uma foto')]) {
      const res = await api.upload(device.auth, data).expect(415)
      expect(res.body).toMatchObject({ code: 'unsupported_media_type' })
    }
    await expect(storedKeys(device.account.id)).resolves.toEqual([])
  })

  it('arquivo ou multipart inválido: 400 validation_error', async () => {
    const device = await api.signUp()
    const jpeg = await photo()
    const post = () => api.http().post('/v1/me/avatar').set(device.auth)
    const attempts = [
      () => api.upload(device.auth, jpeg.subarray(0, 40)),
      () => post(),
      () => post().send({ file: 'x' }),
      () => post().attach('outro', jpeg, 'a.jpg'),
      () => post().field('extra', '1').attach('file', jpeg, 'a.jpg'),
      () => post().attach('file', jpeg, 'a.jpg').attach('file', jpeg, 'b.jpg'),
      () =>
        post()
          .set('Content-Type', 'multipart/form-data; boundary=cz')
          .send('--cz\r\nContent-Disposition: form-data; name="file"; filename="a.jpg"\r\n\r\nabc'),
    ]
    for (const attempt of attempts) {
      const res = await attempt().expect(400)
      expect(res.body).toMatchObject({ code: 'validation_error' })
    }
  })

  it('envios simultâneos deixam uma foto só', async () => {
    const device = await api.signUp()
    const jpeg = await photo()
    await Promise.all(Array.from({ length: 5 }, () => api.upload(device.auth, jpeg).expect(200)))

    const rows = await assets(device.account.id)
    expect(rows).toHaveLength(5)
    expect(rows.filter((row) => !row.deleted_at)).toHaveLength(1)
    await expect(storedKeys(device.account.id)).resolves.toHaveLength(1)
    expect((await fetch((await api.getMe(device.auth)).avatar?.url ?? '')).status).toBe(200)
  })
})
