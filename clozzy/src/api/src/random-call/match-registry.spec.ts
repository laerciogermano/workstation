import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CONNECT_TIMEOUT_MS,
  MatchRegistry,
  RECONNECT_GRACE_MS,
  REPORT_WINDOW_MS,
  type EndReason,
} from './match-registry.js'

describe('MatchRegistry', () => {
  let registry: MatchRegistry
  let ended: [EndReason, string[]][]

  beforeEach(() => {
    vi.useFakeTimers()
    registry = new MatchRegistry({ now: () => Date.now() })
    ended = []
    registry.subscribe({ matched: () => {}, ended: (_, reason, recipients) => ended.push([reason, recipients]) })
  })
  afterEach(() => {
    registry.onModuleDestroy()
    vi.useRealTimers()
  })

  it('sem conexão em 8 s, encerra para os dois', () => {
    registry.create('a', 'b')
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS)
    expect(ended).toEqual([['timeout', ['a', 'b']]])
  })

  it('só a confirmação dos dois cancela o prazo', () => {
    const { id } = registry.create('a', 'b')
    expect(registry.confirmConnected(id, 'a')).toBe(true)
    expect(registry.confirmConnected(id, 'a')).toBe(false)
    expect(registry.confirmConnected(id, 'b')).toBe(true)
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS)
    expect(ended).toEqual([])
  })

  it('a queda espera 5 s antes de encerrar', () => {
    const { id } = registry.create('a', 'b')
    registry.confirmConnected(id, 'a')
    registry.confirmConnected(id, 'b')
    registry.dropAfterGrace('a')
    vi.advanceTimersByTime(RECONNECT_GRACE_MS - 1)
    expect(ended).toEqual([])
    vi.advanceTimersByTime(1)
    expect(ended).toEqual([['disconnected', ['b']]])
  })

  it('a volta dentro do prazo mantém o par', () => {
    const { id } = registry.create('a', 'b')
    registry.confirmConnected(id, 'a')
    registry.confirmConnected(id, 'b')
    registry.dropAfterGrace('a')
    registry.cancelDrop('a')
    vi.advanceTimersByTime(60_000)
    expect(registry.activeOf('a')?.id).toBe(id)
  })

  it('denúncia: só participante, até 10 min depois do par', () => {
    const { id } = registry.create('a', 'b')
    expect(registry.reportable(id, 'a')).toEqual({ status: 'ok', reportedId: 'b' })
    expect(registry.reportable(id, 'c')).toEqual({ status: 'forbidden' })
    expect(registry.reportable('outro', 'a')).toEqual({ status: 'unknown' })
    registry.end(id, 'skipped')
    vi.advanceTimersByTime(REPORT_WINDOW_MS)
    expect(registry.reportable(id, 'b')).toEqual({ status: 'ok', reportedId: 'a' })
    vi.advanceTimersByTime(1)
    expect(registry.reportable(id, 'b')).toEqual({ status: 'forbidden' })
  })

  it('a limpeza esquece o par antigo', () => {
    const { id } = registry.create('a', 'b')
    registry.end(id, 'skipped')
    vi.advanceTimersByTime(2 * REPORT_WINDOW_MS + 1)
    registry.purge()
    expect(registry.reportable(id, 'a')).toEqual({ status: 'unknown' })
    expect(registry.metRecently('a', 'b')).toBe(false)
  })
})
