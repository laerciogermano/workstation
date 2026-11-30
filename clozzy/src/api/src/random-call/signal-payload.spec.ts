import { describe, expect, it } from 'vitest'
import { parseSignal, SIGNAL_MAX_BYTES } from './signal-payload.js'

const matchId = '0199f000-0000-7000-8000-000000000001'

describe('parseSignal', () => {
  it('repassa só os campos conhecidos', () => {
    expect(parseSignal({ matchId, description: { type: 'offer', sdp: 'v=0', extra: 1 }, other: 2 })).toEqual({
      matchId,
      description: { type: 'offer', sdp: 'v=0' },
    })
    expect(parseSignal({ matchId, candidate: { candidate: 'candidate:1', sdpMid: '0', x: 1 } })).toEqual({
      matchId,
      candidate: { candidate: 'candidate:1', sdpMid: '0' },
    })
    expect(parseSignal({ matchId, candidate: null })).toEqual({ matchId, candidate: null })
  })

  it.each([
    undefined,
    'texto',
    {},
    { matchId },
    { matchId: '1', candidate: null },
    { matchId, description: { type: 'chat', sdp: 'oi' } },
    { matchId, description: { type: 'offer', sdp: 1 } },
    { matchId, description: { type: 'offer' }, candidate: null },
    { matchId, candidate: { candidate: 1 } },
    { matchId, description: { type: 'offer', sdp: 'a'.repeat(SIGNAL_MAX_BYTES) } },
  ])('recusa %#', (body) => {
    expect(parseSignal(body)).toBeNull()
  })
})
