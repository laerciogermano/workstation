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

describe('EP05 · Curtir', () => {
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

  const pair = async () => {
    const a = await person()
    const b = await person()
    await a.call.join()
    await b.call.join()
    const [found] = await Promise.all([a.call.next('match.found'), b.call.next('match.found')])
    return { a, b, found, matchId: found.matchId }
  }

  it('o match diz que dá para curtir; A curte e só B é avisado', async () => {
    const { a, b, found, matchId } = await pair()
    expect(found.likeEnabled).toBe(true)
    await expect(a.call.send('call.like', { matchId })).resolves.toEqual({})
    await expect(b.call.next('call.liked')).resolves.toEqual({ matchId, fromPublicId: a.account.id })
    await quiet()
    expect(a.call.received('call.liked') || a.call.received('call.mutual_like')).toBe(false)
    expect(b.call.received('call.mutual_like')).toBe(false)
  })

  it('os dois curtem: os dois recebem o mútuo uma vez e a chamada segue', async () => {
    const { a, b, matchId } = await pair()
    await a.call.send('call.connected', { matchId, relay: false })
    await b.call.send('call.connected', { matchId, relay: false })
    await a.call.send('call.like', { matchId })
    await b.call.send('call.like', { matchId })
    await expect(a.call.next('call.mutual_like')).resolves.toEqual({ matchId })
    await expect(b.call.next('call.mutual_like')).resolves.toEqual({ matchId })
    await expect(b.call.send('call.like', { matchId })).resolves.toEqual({ code: 'already_liked' })
    await quiet()
    expect(a.call.received('call.mutual_like') || b.call.received('call.mutual_like')).toBe(false)
    expect(a.call.received('match.ended')).toBe(false)
    await expect(a.call.send('signal', { matchId, candidate: null })).resolves.toEqual({})
  })

  it('o segundo toque responde already_liked sem evento extra', async () => {
    const { a, b, matchId } = await pair()
    await a.call.send('call.like', { matchId })
    await b.call.next('call.liked')
    await expect(a.call.send('call.like', { matchId })).resolves.toEqual({ code: 'already_liked' })
    await quiet()
    expect(b.call.received('call.liked')).toBe(false)
  })

  it('sem par, par errado ou corpo errado', async () => {
    const { call } = await person()
    await expect(call.send('call.like', { matchId: crypto.randomUUID() })).resolves.toEqual({ code: 'not_in_call' })
    await expect(call.send('call.like', {})).resolves.toEqual({ code: 'validation_error' })
    const { a, matchId } = await pair()
    await a.call.send('call.skip', { matchId })
    await expect(a.call.send('call.like', { matchId })).resolves.toEqual({ code: 'not_in_call' })
  })

  it('limita a 5 call.like em 10 s por conta', async () => {
    const { a, matchId } = await pair()
    await a.call.send('call.like', { matchId })
    for (let i = 0; i < 4; i++) {
      await expect(a.call.send('call.like', { matchId })).resolves.toEqual({ code: 'already_liked' })
    }
    await expect(a.call.send('call.like', { matchId })).resolves.toEqual({ code: 'rate_limited' })
    clock.jump(10_000)
    await expect(a.call.send('call.like', { matchId })).resolves.toEqual({ code: 'already_liked' })
  })

  it('CALL_LIKE_ENABLED=false recusa e o match não oferece o botão', async () => {
    await withEnv('CALL_LIKE_ENABLED', false, async () => {
      const { a, found, matchId } = await pair()
      expect(found).not.toHaveProperty('likeEnabled')
      await expect(a.call.send('call.like', { matchId })).resolves.toEqual({ code: 'like_disabled' })
    })
  })
})
