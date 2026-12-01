import { describe, expect, it } from 'vitest'
import { distanceBetween, publicDistance, radiusFor } from './geo.js'

const CURITIBA = { lat: -25.4284, lng: -49.2733 }
const SAO_PAULO = { lat: -23.5505, lng: -46.6333 }

describe('distanceBetween', () => {
  it('mede a distância entre duas cidades', () => {
    expect(distanceBetween(CURITIBA, SAO_PAULO) / 1_000).toBeCloseTo(338.6, 0)
  })

  it('é zero no mesmo ponto e não depende da ordem', () => {
    expect(distanceBetween(CURITIBA, CURITIBA)).toBe(0)
    expect(distanceBetween(CURITIBA, SAO_PAULO)).toBeCloseTo(distanceBetween(SAO_PAULO, CURITIBA), 6)
  })

  it('atravessa o meridiano de 180°', () => {
    expect(distanceBetween({ lat: 0, lng: 179.999 }, { lat: 0, lng: -179.999 })).toBeLessThan(300)
  })
})

describe('radiusFor', () => {
  it.each([
    [0, 5_000],
    [2_999, 5_000],
    [3_000, 25_000],
    [7_999, 25_000],
    [8_000, 100_000],
    [14_999, 100_000],
    [15_000, Number.POSITIVE_INFINITY],
  ])('espera de %i ms aceita até %s m', (waited, meters) => {
    expect(radiusFor(waited)).toBe(meters)
  })
})

describe('publicDistance', () => {
  it.each([
    [0, 0],
    [99, 0],
    [100, 100],
    [799.6, 800],
    [1_249, 1_200],
  ])('%s m vira %i m', (meters, shown) => {
    expect(publicDistance(meters)).toBe(shown)
  })
})
