import { act, renderHook } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import type { AckResult } from './signaling'
import { useCallLike, type LikeEvent } from './useCallLike'

function fakeChannel() {
  const listeners = new Set<(event: LikeEvent) => void>()
  return {
    send: vi.fn((): Promise<AckResult> => Promise.resolve(undefined)),
    subscribe: (listener: (event: LikeEvent) => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    receive: (event: LikeEvent) => act(() => listeners.forEach((listener) => listener(event))),
  }
}

function setup(matchId: string | null = 'match-1') {
  const channel = fakeChannel()
  const view = renderHook((id: string | null) => useCallLike(channel, id), { initialProps: matchId })
  return { channel, ...view }
}

describe('useCallLike', () => {
  test('emite a curtida do par atual', async () => {
    const { channel, result } = setup()
    await act(() => result.current.like())
    expect(channel.send).toHaveBeenCalledWith('match-1')
    expect(result.current.iLiked).toBe(true)
  })

  test('already_liked conta como curtido', async () => {
    const { channel, result } = setup()
    channel.send.mockResolvedValueOnce('already_liked')
    await act(() => result.current.like())
    expect(result.current.iLiked).toBe(true)
  })

  test('sem par não emite', async () => {
    const { channel, result } = setup(null)
    await act(() => result.current.like())
    expect(channel.send).not.toHaveBeenCalled()
  })

  test('ouve o par e o mútuo, e ignora outro matchId', () => {
    const { channel, result } = setup()
    channel.receive({ type: 'liked', matchId: 'antigo' })
    expect(result.current.peerLiked).toBe(false)
    channel.receive({ type: 'liked', matchId: 'match-1' })
    channel.receive({ type: 'mutual', matchId: 'match-1' })
    expect(result.current).toMatchObject({ peerLiked: true, mutual: true })
  })

  test('o estado acaba com o par', () => {
    const { channel, result, rerender } = setup()
    channel.receive({ type: 'liked', matchId: 'match-1' })
    rerender('match-2')
    expect(result.current).toMatchObject({ iLiked: false, peerLiked: false, mutual: false })
  })
})
