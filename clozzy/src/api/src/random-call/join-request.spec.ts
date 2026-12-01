import { describe, expect, it } from 'vitest'
import { parseJoinRequest } from './join-request.js'

describe('parseJoinRequest', () => {
  it.each([undefined, null, [], {}, { mode: 'random' }])('%o é a fila do EP02', (body) => {
    expect(parseJoinRequest(body)).toEqual({ mode: 'random' })
  })

  it('aceita a posição nos limites', () => {
    expect(parseJoinRequest({ mode: 'nearby', lat: -90, lng: 180 })).toEqual({
      mode: 'nearby',
      position: { lat: -90, lng: 180 },
      isRefresh: false,
    })
  })

  it.each([
    { mode: 'nearby' },
    { mode: 'nearby', lat: 1 },
    { mode: 'nearby', lat: 90.1, lng: 0 },
    { mode: 'nearby', lat: 0, lng: -180.1 },
    { mode: 'nearby', lat: '1', lng: 2 },
    { mode: 'nearby', lat: Number.NaN, lng: 0 },
    { mode: 'outro' },
    'nearby',
    ['nearby'],
  ])('recusa %o', (body) => {
    expect(parseJoinRequest(body)).toBeNull()
  })
})
