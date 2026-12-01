export type Position = { lat: number; lng: number }

const EARTH_RADIUS_M = 6_371_008.8
/** a distância sai em passos de 100 m: menos precisão para quem tentar achar o endereço do par */
const DISTANCE_STEP_M = 100

/** O raio aceito cresce com a espera (limiar em ms, raio em metros). Do maior limiar para o menor. */
export const NEARBY_RADII = [
  { afterMs: 15_000, meters: Number.POSITIVE_INFINITY },
  { afterMs: 8_000, meters: 100_000 },
  { afterMs: 3_000, meters: 25_000 },
  { afterMs: 0, meters: 5_000 },
] as const

export const radiusFor = (waitedMs: number): number =>
  NEARBY_RADII.find(({ afterMs }) => waitedMs >= afterMs)?.meters ?? 0

const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Haversine: distância na superfície da Terra, em metros. */
export function distanceBetween(a: Position, b: Position): number {
  const lat = Math.sin(radians(b.lat - a.lat) / 2) ** 2
  const lng = Math.sin(radians(b.lng - a.lng) / 2) ** 2
  const h = lat + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * lng
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** O que o par fica sabendo: `0` = a menos de 100 m. */
export const publicDistance = (meters: number): number =>
  meters < DISTANCE_STEP_M ? 0 : Math.round(meters / DISTANCE_STEP_M) * DISTANCE_STEP_M
