import { ConfigService } from '@nestjs/config'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Clock } from '../../src/random-call/clock.js'
import { MatchmakingService } from '../../src/random-call/matchmaking.service.js'
import { startApp, type Api } from '../support/api.js'
import { CallClient, jumpClock } from '../support/call.js'

/** mais que o intervalo do tick: o que fosse parear já teria pareado */
const QUIET_MS = 1_200
const quiet = () => new Promise((resolve) => setTimeout(resolve, QUIET_MS))

const clock = jumpClock()

/** metros para o norte de um ponto em Curitiba */
const at = (meters: number) => ({ mode: 'nearby', lat: -25.4284 + meters / 111_195, lng: -49.2733 })

describe('EP03 · Pessoas próximas', () => {
  let api: Api
  const clients: CallClient[] = []

  beforeAll(async () => {
    api = await startApp({ customize: (builder) => builder.overrideProvider(Clock).useValue(clock) })
  })
  afterAll(() => api.close())
  afterEach(async () => {
    clients.splice(0).forEach((client) => client.close())
    // ninguém sobra na fila para o cenário seguinte
    await vi.waitFor(() => expect(api.app.get(MatchmakingService).size).toBe(0))
  })

  /** Conta nova já ligada ao socket. */
  const person = async () => {
    const opened = await api.signUp()
    const call = await CallClient.open(api, { token: opened.accessToken })
    clients.push(call)
    return { ...opened, call }
  }

  /** Roda o cenário com uma variável trocada. */
  const withEnv = async (name: string, value: boolean, scenario: () => Promise<void>) => {
    const config = api.app.get(ConfigService)
    const get: (key: string, options?: object) => unknown = config.get.bind(config)
    const spy = vi
      .spyOn(config, 'get')
      .mockImplementation((key: string) => (key === name ? value : get(key, { infer: true })))
    try {
      await scenario()
    } finally {
      spy.mockRestore()
    }
  }

  it('dois na fila a 800 m pareiam, com a distância no match.found', async () => {
    const a = await person()
    const b = await person()
    await expect(a.call.join(at(0))).resolves.toEqual({})
    await expect(b.call.join(at(800))).resolves.toEqual({})
    const [foundA, foundB] = await Promise.all([a.call.next('match.found'), b.call.next('match.found')])
    expect(foundA.matchId).toBe(foundB.matchId)
    expect([foundA.distanceM, foundB.distanceM]).toEqual([800, 800])
    // a posição não sai da fila: o par recebe só a distância
    expect(JSON.stringify(foundA)).not.toContain('-25.4')
  })

  it('a 40 km não pareiam no começo; depois de 8 s o raio de 100 km permite', async () => {
    const a = await person()
    const b = await person()
    await a.call.join(at(0))
    await b.call.join(at(40_000))
    await quiet()
    expect(b.call.received('match.found')).toBe(false)
    clock.jump(8_000)
    await expect(b.call.next('match.found')).resolves.toMatchObject({ distanceM: 40_000 })
  })

  it.each([
    { mode: 'nearby' },
    { mode: 'nearby', lng: -49 },
    { mode: 'nearby', lat: 91, lng: 0 },
    { mode: 'nearby', lat: '1', lng: 1 },
  ])('recusa %o e não entra na fila', async (body) => {
    const { call } = await person()
    await expect(call.join(body)).resolves.toEqual({ code: 'validation_error' })
    expect(api.app.get(MatchmakingService).size).toBe(0)
  })

  it('a posição nova pareia quem chegou perto', async () => {
    const a = await person()
    const b = await person()
    await a.call.join(at(0))
    await b.call.join(at(60_000))
    await expect(b.call.join({ ...at(500), refresh: true })).resolves.toEqual({})
    await expect(a.call.next('match.found')).resolves.toMatchObject({ distanceM: 500 })
  })

  it('a posição nova que chega depois do par não o encerra', async () => {
    const a = await person()
    const b = await person()
    await a.call.join(at(0))
    await b.call.join(at(10))
    const { matchId } = await a.call.next('match.found')
    await expect(a.call.join({ ...at(0), refresh: true })).resolves.toEqual({})
    await expect(a.call.send('signal', { matchId, candidate: null })).resolves.toEqual({})
    expect(b.call.received('match.ended')).toBe(false)
    expect(api.app.get(MatchmakingService).size).toBe(0)
  })

  it('o modo do mundo todo não exige posição nem se mistura com o de perto', async () => {
    const a = await person()
    const b = await person()
    const c = await person()
    await a.call.join(at(0))
    await b.call.join()
    await quiet()
    expect(b.call.received('match.found')).toBe(false)
    await expect(c.call.join({ mode: 'random' })).resolves.toEqual({})
    const found = await c.call.next('match.found')
    expect(found).not.toHaveProperty('distanceM')
  })

  it('denúncia e anti-repetição valem no modo de perto', async () => {
    const a = await person()
    const b = await person()
    await a.call.join(at(0))
    await b.call.join(at(10))
    const { matchId } = await a.call.next('match.found')
    await a.call.send('call.skip', { matchId })
    await a.call.join(at(0))
    await b.call.join(at(10))
    await quiet()
    // o primeiro match.found de b é o par pulado
    await b.call.next('match.found')
    expect(b.call.received('match.found')).toBe(false)
    clock.jump(10_000)
    const again = await b.call.next('match.found')

    await api
      .http()
      .post('/v1/random-call/reports')
      .set(a.auth)
      .send({ matchId: again.matchId, reason: 'ofensa' })
      .expect(201)
    await a.call.join(at(0))
    await b.call.join(at(10))
    clock.jump(11 * 60_000)
    await quiet()
    expect(b.call.received('match.found')).toBe(false)
  })

  it('NEARBY_CALL_ENABLED=false recusa só o modo de perto', async () => {
    await withEnv('NEARBY_CALL_ENABLED', false, async () => {
      const { call } = await person()
      await expect(call.join(at(0))).resolves.toEqual({ code: 'nearby_disabled' })
      await expect(call.join()).resolves.toEqual({})
    })
  })
})
