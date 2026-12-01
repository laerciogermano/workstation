import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { ConfigService } from '@nestjs/config'
import sharp from 'sharp'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Clock } from '../../src/random-call/clock.js'
import type { MatchFound } from '../../src/random-call/events.js'
import { MatchmakingService } from '../../src/random-call/matchmaking.service.js'
import { photo, startApp, unauthorized, type Api, type Auth } from '../support/api.js'
import { CallClient, jumpClock } from '../support/call.js'
import { testEnv } from '../support/test-env.js'

/** mais que o intervalo do tick: o que fosse parear já teria pareado */
const QUIET_MS = 1_200
const quiet = () => new Promise((resolve) => setTimeout(resolve, QUIET_MS))

const clock = jumpClock()
const startCallApp = () =>
  startApp({ customize: (builder) => builder.overrideProvider(Clock).useValue(clock) })

describe('EP02 · Random Call', () => {
  let api: Api
  const clients: CallClient[] = []

  beforeAll(async () => (api = await startCallApp()))
  afterAll(() => api.close())
  afterEach(async () => {
    clients.splice(0).forEach((client) => client.close())
    // ninguém sobra na fila para o cenário seguinte
    await vi.waitFor(() => expect(api.app.get(MatchmakingService).size).toBe(0))
  })

  const connect = async (accessToken: string, target = api, headers?: Record<string, string>) => {
    const client = await CallClient.open(target, { token: accessToken }, { headers })
    clients.push(client)
    return client
  }

  /** Conta nova já ligada ao socket. */
  const person = async () => {
    const opened = await api.signUp()
    return { ...opened, call: await connect(opened.accessToken) }
  }

  /** Dois na fila, par formado. */
  const pair = async () => {
    const a = await person()
    const b = await person()
    await a.call.join()
    await b.call.join()
    const [foundA, foundB] = await Promise.all([a.call.next('match.found'), b.call.next('match.found')])
    return { a, b, foundA, foundB, matchId: foundA.matchId }
  }

  const connected = (call: CallClient, matchId: string) => call.send('call.connected', { matchId, relay: false })

  const report = (auth: Auth, fields: Record<string, string>, frame?: Buffer) => {
    const request = api.http().post('/v1/random-call/reports').set(auth)
    for (const [name, value] of Object.entries(fields)) request.field(name, value)
    if (frame) request.attach('frame', frame, { filename: 'frame.jpg', contentType: 'image/jpeg' })
    return request
  }

  describe('sessão no socket', () => {
    it.each([{}, { token: 'adulterado' }])('recusa o handshake com %o', async (auth) => {
      await expect(CallClient.open(api, auth)).rejects.toThrow('unauthorized')
    })

    it('não aceita o token na URL', async () => {
      const { accessToken } = await api.signUp()
      await expect(CallClient.open(api, {}, { query: { token: accessToken } })).rejects.toThrow('unauthorized')
    })

    it('recusa o token do aparelho e a sessão encerrada', async () => {
      const device = await api.signUp()
      await expect(CallClient.open(api, { token: device.deviceToken })).rejects.toThrow('unauthorized')
      await api.http().delete('/v1/sessions/current').set(device.auth).expect(204)
      await expect(CallClient.open(api, { token: device.accessToken })).rejects.toThrow('unauthorized')
    })
  })

  describe('F02 · parear', () => {
    it('dois na fila: um recebe offer, outro answer, mesmo matchId', async () => {
      const first = await api.signUp()
      await api.http().patch('/v1/me').set(first.auth).send({ displayName: 'Ana Júlia' }).expect(200)
      await api.upload(first.auth, await photo()).expect(200)
      const a = { ...first, call: await connect(first.accessToken) }
      const b = await person()

      await expect(a.call.join()).resolves.toEqual({})
      await expect(b.call.join()).resolves.toEqual({})
      const [foundA, foundB] = await Promise.all([a.call.next('match.found'), b.call.next('match.found')])

      expect(foundA.matchId).toBe(foundB.matchId)
      expect([foundA.role, foundB.role]).toEqual(['offer', 'answer'])
      expect(foundB.peer).toEqual({ name: 'Ana Júlia', avatarUrl: expect.stringContaining('/avatars/') as string })
      expect(foundA.peer).toEqual({ name: '' })
      // credencial TURN própria de cada um, com a conta pública
      const usernameOf = (found: MatchFound) => found.iceServers[1]?.username ?? ''
      expect(usernameOf(foundA).split(':')[1]).toBe(a.account.id)
      expect(usernameOf(foundB).split(':')[1]).toBe(b.account.id)
      expect(foundA.iceTransportPolicy).toBeUndefined()
    })

    it('sem proxy confiável, ignora a cidade mandada pelo navegador', async () => {
      const first = await api.signUp()
      const spoofed = await connect(first.accessToken, api, { 'x-geo-city': 'Curitiba', 'x-geo-region': 'PR' })
      const b = await person()
      await spoofed.join()
      await b.call.join()
      await expect(b.call.next('match.found')).resolves.toMatchObject({ peer: { name: '' } })
    })

    it('repassa SDP e ICE só entre os dois', async () => {
      const { a, b, matchId } = await pair()
      const description = { type: 'offer', sdp: 'v=0' }
      await expect(a.call.send('signal', { matchId, description })).resolves.toEqual({})
      await expect(b.call.next('signal')).resolves.toEqual({ matchId, description })
      const candidate = { candidate: 'candidate:1 1 udp 1 10.0.0.1 9 typ host', sdpMid: '0', sdpMLineIndex: 0 }
      await b.call.send('signal', { matchId, candidate })
      await expect(a.call.next('signal')).resolves.toEqual({ matchId, candidate })
    })

    it('signal de quem não está no match é ignorado', async () => {
      const { a, b, matchId } = await pair()
      const intruder = await person()
      const body = { matchId, candidate: null }
      await expect(intruder.call.send('signal', body)).resolves.toEqual({ code: 'not_in_call' })
      await expect(a.call.send('signal', { ...body, matchId: crypto.randomUUID() })).resolves.toEqual({
        code: 'not_in_call',
      })
      expect(a.call.received('signal') || b.call.received('signal')).toBe(false)
    })

    it('recusa signal acima de 16 KB', async () => {
      const { a, b, matchId } = await pair()
      const description = { type: 'offer', sdp: 'a'.repeat(16 * 1024) }
      await expect(a.call.send('signal', { matchId, description })).resolves.toEqual({ code: 'validation_error' })
      expect(b.call.received('signal')).toBe(false)
    })

    it('limita queue.join a 30 por minuto por conta', async () => {
      const { call } = await person()
      for (let i = 0; i < 30; i++) await expect(call.join()).resolves.toEqual({})
      await expect(call.join()).resolves.toEqual({ code: 'rate_limited' })
      clock.jump(60_000)
      await expect(call.join()).resolves.toEqual({})
    })

    it('queue.leave tira da fila', async () => {
      const a = await person()
      const b = await person()
      await a.call.join()
      await a.call.send('queue.leave')
      await b.call.join()
      await quiet()
      expect(b.call.received('match.found')).toBe(false)
    })
  })

  describe('pular, parar e prazos', () => {
    it('A pula: os dois recebem match.ended e voltam a parear depois de 10 s', async () => {
      const { a, b, matchId } = await pair()
      await expect(a.call.send('call.skip', { matchId })).resolves.toEqual({})
      await expect(a.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'skipped' })
      await expect(b.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'skipped' })

      await a.call.join()
      await b.call.join()
      await quiet()
      expect(a.call.received('match.found')).toBe(false)
      clock.jump(10_000)
      const [foundA, foundB] = await Promise.all([a.call.next('match.found'), b.call.next('match.found')])
      expect(foundA.matchId).toBe(foundB.matchId)
      expect(foundA.matchId).not.toBe(matchId)
    })

    it('parar: só quem ficou é avisado e quem parou sai da fila', async () => {
      const { a, b, matchId } = await pair()
      await a.call.send('call.stop', { matchId })
      await expect(b.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'stopped' })
      await b.call.join()
      clock.jump(10_000)
      await quiet()
      expect(a.call.received('match.ended')).toBe(false)
      expect(b.call.received('match.found')).toBe(false)
    })

    it('skip e stop sem par ativo respondem not_in_call', async () => {
      const { call } = await person()
      const body = { matchId: crypto.randomUUID() }
      await expect(call.send('call.skip', body)).resolves.toEqual({ code: 'not_in_call' })
      await expect(call.send('call.stop', body)).resolves.toEqual({ code: 'not_in_call' })
      await expect(call.send('call.skip', {})).resolves.toEqual({ code: 'validation_error' })
    })

    it('conexão que não completa em 8 s devolve os dois', async () => {
      const { a, b, matchId } = await pair()
      await connected(a.call, matchId)
      await expect(a.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'timeout' })
      await expect(b.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'timeout' })
    })

    it('queda do socket por 5 s encerra o par', async () => {
      const { a, b, matchId } = await pair()
      await connected(a.call, matchId)
      await connected(b.call, matchId)
      const started = Date.now()
      a.call.socket.io.engine.close()
      await expect(b.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'disconnected' })
      expect(Date.now() - started).toBeGreaterThanOrEqual(4_900)
    })

    it('volta antes de 5 s mantém o par', async () => {
      const { a, b, matchId } = await pair()
      await connected(a.call, matchId)
      await connected(b.call, matchId)
      a.call.socket.io.engine.close()
      await new Promise((resolve) => setTimeout(resolve, 200))
      const back = await connect(a.accessToken)
      await expect(back.send('signal', { matchId, candidate: null })).resolves.toEqual({})
      await expect(b.call.next('signal')).resolves.toMatchObject({ matchId })
    })

    it('sair da tela encerra na hora', async () => {
      const { a, b, matchId } = await pair()
      a.call.close()
      await expect(b.call.next('match.ended', 2_000)).resolves.toEqual({ matchId, reason: 'disconnected' })
    })

    it('segunda aba da mesma conta: a nova fica, a antiga cai', async () => {
      const { a, b, matchId } = await pair()
      const newer = await connect(a.accessToken)
      await expect(a.call.next('disconnect')).resolves.toBe('io server disconnect')
      await expect(b.call.next('match.ended', 2_000)).resolves.toEqual({ matchId, reason: 'disconnected' })
      await expect(newer.join()).resolves.toEqual({})
    })

    it('a própria conta nunca forma par consigo', async () => {
      const a = await person()
      await a.call.join()
      const newer = await connect(a.accessToken)
      await newer.join()
      await quiet()
      expect(newer.received('match.found')).toBe(false)
      expect(api.app.get(MatchmakingService).size).toBe(1)
    })
  })

  describe('denúncia', () => {
    const storedFrame = async (key: string) => {
      const s3 = new S3Client({
        endpoint: testEnv.S3_ENDPOINT,
        region: 'us-east-1',
        forcePathStyle: true,
        credentials: { accessKeyId: testEnv.S3_ACCESS_KEY, secretAccessKey: testEnv.S3_SECRET_KEY },
      })
      const { Body } = await s3.send(new GetObjectCommand({ Bucket: testEnv.S3_BUCKET, Key: key }))
      const bytes = await Body?.transformToByteArray()
      s3.destroy()
      return Buffer.from(bytes ?? [])
    }

    it('A denuncia B: encerra, guarda o caso e nunca mais pareia os dois', async () => {
      const { a, b, matchId } = await pair()
      const frame = await sharp(await photo()).withExif({ IFD0: { Copyright: 'segredo' } }).toBuffer()

      const res = await report(a.auth, { matchId, reason: '  ofensa  ' }, frame).expect(201)
      const { id } = res.body as { id: string }

      await expect(a.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'reported' })
      await expect(b.call.next('match.ended')).resolves.toEqual({ matchId, reason: 'reported' })
      const [row] = await api.db.query<{ reason: string; evidence_key: string; reporter: string; reported: string }[]>(
        `select r.reason, r.evidence_key, x.public_id as reporter, y.public_id as reported
           from clozzy.random_call_reports r
           join clozzy.accounts x on x.id = r.reporter_id
           join clozzy.accounts y on y.id = r.reported_id
          where r.public_id = $1 and r.match_id = $2`,
        [id, matchId],
      )
      expect(row).toMatchObject({ reason: 'ofensa', reporter: a.account.id, reported: b.account.id })
      const meta = await sharp(await storedFrame(row?.evidence_key ?? '')).metadata()
      expect(meta).toMatchObject({ format: 'webp' })
      expect(meta.exif).toBeUndefined()

      await a.call.join()
      await b.call.join()
      clock.jump(11 * 60_000)
      await quiet()
      expect(a.call.received('match.found')).toBe(false)
    })

    it('a exclusão vale depois do reinício da API', async () => {
      const { a, b, matchId } = await pair()
      await report(b.auth, { matchId, reason: 'ofensa' }).expect(201)
      const restarted = await startCallApp()
      const again = [await connect(a.accessToken, restarted), await connect(b.accessToken, restarted)]
      for (const call of again) await call.join()
      clock.jump(11 * 60_000)
      await quiet()
      expect(again.some((call) => call.received('match.found'))).toBe(false)
      expect(restarted.app.get(MatchmakingService).size).toBe(2)
      again.forEach((call) => call.close())
      await restarted.close()
    })

    it('aceita até 10 min depois do par, só de quem estava nele', async () => {
      const { a, b, matchId } = await pair()
      const outsider = await person()
      await report(outsider.auth, { matchId, reason: 'x' }).expect(403)
      await a.call.send('call.skip', { matchId })
      await a.call.next('match.ended')
      clock.jump(9 * 60_000)
      await report(b.auth, { matchId, reason: 'x' }).expect(201)
      clock.jump(2 * 60_000)
      const late = await report(a.auth, { matchId, reason: 'x' }).expect(403)
      expect(late.body).toMatchObject({ code: 'forbidden' })
    })

    it('sem sessão: 401; par desconhecido: 404', async () => {
      const matchId = crypto.randomUUID()
      const anonymous = await api.http().post('/v1/random-call/reports').send({ matchId, reason: 'x' }).expect(401)
      expect(anonymous.body).toEqual(unauthorized)
      const { auth } = await api.signUp()
      const missing = await api.http().post('/v1/random-call/reports').set(auth).send({ matchId, reason: 'x' })
      expect(missing.status).toBe(404)
      expect(missing.body).toMatchObject({ code: 'match_not_found' })
    })

    it.each([
      { reason: 'x' },
      { matchId: 'par', reason: 'x' },
      { matchId: '0199f000-0000-7000-8000-000000000001' },
      { matchId: '0199f000-0000-7000-8000-000000000001', reason: '   ' },
      { matchId: '0199f000-0000-7000-8000-000000000001', reason: 'a'.repeat(281) },
    ])('400 para %o', async (fields) => {
      const { auth } = await api.signUp()
      const res = await report(auth, fields as Record<string, string>).expect(400)
      expect(res.body).toMatchObject({ code: 'validation_error' })
    })

    it('413 acima de 2 MiB e 415 fora de JPEG e WebP', async () => {
      const { a, matchId } = await pair()
      const fields = { matchId, reason: 'x' }
      const big = await report(a.auth, fields, Buffer.alloc(2 * 1024 * 1024 + 1, 1)).expect(413)
      expect(big.body).toMatchObject({ code: 'payload_too_large' })
      const png = await report(a.auth, fields, await photo('png')).expect(415)
      expect(png.body).toMatchObject({ code: 'unsupported_media_type' })
    })
  })

  describe('RN-20 · lista de denunciados', () => {
    type Item = { id: string; createdAt: string; displayName: string | null; photoUrl: string | null }
    const listOf = async (auth: Auth) =>
      (await api.http().get('/v1/random-call/reports').set(auth).expect(200)).body as Item[]
    const remove = (auth: Auth, id: string) => api.http().delete(`/v1/random-call/reports/${id}`).set(auth)

    it('mostra só as próprias denúncias, com o nome e a foto', async () => {
      const { a, b, matchId } = await pair()
      await api.http().patch('/v1/me').set(b.auth).send({ displayName: 'Bia' }).expect(200)
      await report(a.auth, { matchId, reason: 'ofensa' }, await photo()).expect(201)

      const res = await api.http().get('/v1/random-call/reports').set(a.auth).expect(200)
      expect(res.headers['cache-control']).toBe('no-store')
      const [item, ...rest] = res.body as Item[]
      expect(rest).toEqual([])
      expect(item).toMatchObject({ displayName: 'Bia' })
      const picture = await fetch(item?.photoUrl ?? '')
      expect(picture.status).toBe(200)
      expect(await listOf(b.auth)).toEqual([])
    })

    it('remover apaga a linha e a foto, e os dois voltam a parear', async () => {
      const { a, b, matchId } = await pair()
      await report(a.auth, { matchId, reason: 'ofensa' }, await photo()).expect(201)
      const [item] = await listOf(a.auth)

      await remove(a.auth, item?.id ?? '').expect(204)

      expect(await listOf(a.auth)).toEqual([])
      expect((await fetch(item?.photoUrl ?? '')).status).toBe(404)
      await Promise.all([a.call.next('match.ended'), b.call.next('match.ended')])
      await a.call.join()
      await b.call.join()
      clock.jump(11 * 60_000)
      await expect(a.call.next('match.found')).resolves.toBeTruthy()
    })

    it('com outra denúncia entre os dois, o par segue separado', async () => {
      const { a, b, matchId } = await pair()
      await report(a.auth, { matchId, reason: 'ofensa' }).expect(201)
      await api.db.query(
        `insert into clozzy.random_call_reports (match_id, reporter_id, reported_id, reason)
         select match_id, reported_id, reporter_id, 'de volta' from clozzy.random_call_reports where match_id = $1`,
        [matchId],
      )
      const [item] = await listOf(a.auth)
      await remove(a.auth, item?.id ?? '').expect(204)

      await a.call.join()
      await b.call.join()
      clock.jump(11 * 60_000)
      await quiet()
      expect(a.call.received('match.found')).toBe(false)
    })

    it('outra conta não remove: 404; sem sessão: 401; id inválido: 400', async () => {
      const { a, b, matchId } = await pair()
      await report(a.auth, { matchId, reason: 'ofensa' }).expect(201)
      const [item] = await listOf(a.auth)
      const other = await remove(b.auth, item?.id ?? '').expect(404)
      expect(other.body).toMatchObject({ code: 'report_not_found' })
      await api.http().get('/v1/random-call/reports').expect(401)
      await api.http().delete(`/v1/random-call/reports/${item?.id}`).expect(401)
      await remove(a.auth, 'x').expect(400)
      expect(await listOf(a.auth)).toHaveLength(1)
    })
  })

  describe('função desligada', () => {
    it('RANDOM_CALL_ENABLED=false recusa a fila e a denúncia', async () => {
      const config = api.app.get(ConfigService)
      const get: (key: string, options?: object) => unknown = config.get.bind(config)
      const spy = vi
        .spyOn(config, 'get')
        .mockImplementation((key: string) => (key === 'RANDOM_CALL_ENABLED' ? false : get(key, { infer: true })))
      try {
        const { auth, call } = await person()
        await expect(call.join()).resolves.toEqual({ code: 'random_call_disabled' })
        const res = await report(auth, { matchId: crypto.randomUUID(), reason: 'x' }).expect(403)
        expect(res.body).toMatchObject({ code: 'random_call_disabled' })
      } finally {
        spy.mockRestore()
      }
    })
  })
})
