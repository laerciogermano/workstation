import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MatchRegistry, type Match } from './match-registry.js'
import { MatchmakingService, SCAN_LIMIT } from './matchmaking.service.js'

const NOBODY: ReadonlySet<string> = new Set()

describe('MatchmakingService', () => {
  let registry: MatchRegistry
  let service: MatchmakingService
  let matches: Match[]

  const join = (id: string, region = 'PR', excluded = NOBODY) => service.join({ id, region, excluded })
  const pairs = () => matches.map((match) => [match.offerAccountId, match.answerAccountId])
  /** o tempo anda em passos de 500 ms, com o tick de cada passo */
  const wait = (ms: number) => {
    for (let passed = 0; passed < ms; passed += 500) {
      vi.advanceTimersByTime(500)
      service.tick()
    }
  }

  beforeEach(() => {
    vi.useFakeTimers()
    const clock = { now: () => Date.now() }
    registry = new MatchRegistry(clock)
    service = new MatchmakingService(registry, clock)
    matches = []
    registry.subscribe({ matched: (match) => matches.push(match), ended: () => {} })
  })
  afterEach(() => {
    registry.onModuleDestroy()
    vi.useRealTimers()
  })

  it('forma o par na hora; o mais antigo cria a offer', () => {
    join('a')
    join('b')
    expect(pairs()).toEqual([['a', 'b']])
    expect(service.size).toBe(0)
  })

  it('a mesma conta ocupa um único lugar e nunca forma par consigo', () => {
    join('a')
    join('a')
    expect(pairs()).toEqual([])
    expect(service.size).toBe(1)
  })

  it.each([
    ['quem entra', new Set(['a']), NOBODY],
    ['quem espera', NOBODY, new Set(['b'])],
  ])('nunca pareia excluídos (lista de %s)', (_, excludedByB, excludedByA) => {
    join('a', 'PR', excludedByA)
    join('b', 'PR', excludedByB)
    wait(60_000)
    expect(pairs()).toEqual([])
  })

  it('block vale para quem já estava na fila', () => {
    join('a')
    service.block('b', 'a')
    join('b')
    wait(60_000)
    expect(pairs()).toEqual([])
  })

  it('prefere a mesma região, mesmo que outra tenha chegado antes', () => {
    join('sp', 'SP')
    join('pr1', 'PR')
    join('pr2', 'PR')
    expect(pairs()).toEqual([['pr1', 'pr2']])
  })

  it('outra região só depois de 2 s de espera', () => {
    join('a', 'SP')
    join('b', 'PR')
    wait(1_500)
    expect(pairs()).toEqual([])
    wait(500)
    expect(pairs()).toEqual([['a', 'b']])
  })

  it('par recém-visto só se repete depois de 10 s', () => {
    join('a')
    join('b')
    registry.end(matches[0]?.id ?? '', 'skipped')
    join('a')
    join('b')
    wait(9_500)
    expect(pairs()).toHaveLength(1)
    wait(500)
    expect(pairs()).toHaveLength(2)
  })

  it('com outra opção, o par recém-visto fica de fora', () => {
    join('a')
    join('b')
    registry.end(matches[0]?.id ?? '', 'skipped')
    join('b')
    wait(15_000)
    join('c', 'PR', new Set(['b']))
    join('a')
    // b esperou mais de 10 s e é o mais antigo, mas c é outra opção para a
    expect(pairs().at(-1)).toEqual(['c', 'a'])
  })

  it('depois de 10 min o par volta a ser comum', () => {
    join('a')
    join('b')
    registry.end(matches[0]?.id ?? '', 'skipped')
    vi.advanceTimersByTime(10 * 60_000)
    join('a')
    join('b')
    expect(pairs()).toHaveLength(2)
  })

  it('leave tira da fila', () => {
    join('a')
    service.leave('a')
    join('b')
    expect(pairs()).toEqual([])
  })

  it(`examina no máximo os ${SCAN_LIMIT} mais antigos`, () => {
    for (let i = 0; i < SCAN_LIMIT; i++) join(`blocked-${i}`, 'PR', new Set(['novo', ...ids(i)]))
    join('longe', 'PR', new Set(ids(SCAN_LIMIT)))
    join('novo')
    expect(pairs()).toEqual([])
  })

  it('15 000 entradas: nenhuma conta repetida na fila nem em dois pares', () => {
    const accounts = 5_000
    for (let i = 0; i < 15_000; i++) {
      const id = String((i * 7) % accounts)
      if (!registry.activeOf(id)) join(id, `R${i % 27}`)
    }
    wait(2_500)
    const paired = pairs().flat()
    expect(new Set(paired).size).toBe(paired.length)
    expect(paired.filter((id) => service.isWaiting(id))).toEqual([])
    expect(paired.length + service.size).toBe(accounts)
  })

  describe('Pessoas próximas (EP03)', () => {
    /** metros para o norte de um ponto em Curitiba */
    const at = (meters: number) => ({ lat: -25.4284 + meters / 111_195, lng: -49.2733 })
    const near = (id: string, meters: number, excluded = NOBODY) =>
      service.join({ id, region: 'PR', excluded, position: at(meters) })

    it('pareia a 800 m na hora e informa a distância', () => {
      near('a', 0)
      near('b', 800)
      expect(pairs()).toEqual([['a', 'b']])
      expect(matches[0]?.nearby).toEqual({ distanceM: 800, radiusM: 5_000, queuedMs: 0 })
    })

    it('a 40 km não pareia nos primeiros raios; aos 8 s o raio de 100 km permite', () => {
      near('a', 0)
      near('b', 40_000)
      wait(2_500)
      expect(pairs()).toEqual([])
      wait(5_000)
      expect(pairs()).toEqual([])
      wait(500)
      expect(pairs()).toEqual([['a', 'b']])
      expect(matches[0]?.nearby).toMatchObject({ radiusM: 100_000, queuedMs: 8_000 })
    })

    it('além de 100 km, só depois de 15 s', () => {
      near('a', 0)
      near('b', 400_000)
      wait(14_500)
      expect(pairs()).toEqual([])
      wait(500)
      expect(pairs()).toEqual([['a', 'b']])
    })

    it('prefere o mais perto, mesmo que outro tenha chegado antes', () => {
      near('longe', 8_000)
      near('perto', 20_000)
      wait(2_000)
      near('eu', 19_000)
      expect(pairs()).toEqual([['perto', 'eu']])
    })

    it('as duas filas não se misturam', () => {
      join('mundo')
      near('perto', 0)
      wait(20_000)
      expect(pairs()).toEqual([])
      expect(service.size).toBe(2)
      near('outro', 10)
      expect(pairs()).toEqual([['perto', 'outro']])
    })

    it('trocar de fila deixa um lugar só', () => {
      near('a', 0)
      join('a')
      expect(service.size).toBe(1)
      near('b', 0)
      expect(pairs()).toEqual([])
    })

    it('posição nova mantém a espera e pareia quem chegou perto', () => {
      near('a', 0)
      near('b', 60_000)
      wait(4_000)
      service.move('b', at(20_000))
      expect(pairs()).toEqual([['b', 'a']])
      expect(matches[0]?.nearby).toMatchObject({ distanceM: 20_000, queuedMs: 4_000 })
    })

    it('posição nova de quem não espera não entra na fila', () => {
      service.move('a', at(0))
      expect(service.size).toBe(0)
    })

    it('exclusão por denúncia vale', () => {
      near('a', 0, new Set(['b']))
      near('b', 10)
      wait(60_000)
      expect(pairs()).toEqual([])
    })

    it('par recém-visto só se repete depois de 10 s', () => {
      near('a', 0)
      near('b', 10)
      registry.end(matches[0]?.id ?? '', 'skipped')
      near('a', 0)
      near('b', 10)
      wait(9_500)
      expect(pairs()).toHaveLength(1)
      wait(500)
      expect(pairs()).toHaveLength(2)
    })

    it('com outra opção no raio, o par recém-visto fica de fora', () => {
      near('a', 0)
      near('b', 10)
      registry.end(matches[0]?.id ?? '', 'skipped')
      near('b', 10)
      wait(11_000)
      near('c', 3_000, new Set(['b']))
      near('a', 0)
      expect(pairs().at(-1)).toEqual(['c', 'a'])
    })
  })

  /** contas bloqueadas entre si, para ocuparem a fila sem formar par */
  const ids = (count: number) => Array.from({ length: count }, (_, i) => `blocked-${i}`)
})
