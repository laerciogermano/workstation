import type { Position } from './geo.js'

export type JoinRequest =
  | { mode: 'random' }
  /** `refresh`: só atualiza a posição de quem já espera */
  | { mode: 'nearby'; position: Position; isRefresh: boolean }

const RANDOM: JoinRequest = { mode: 'random' }

const isCoordinate = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit

/** `queue.join` sem corpo ou com `mode: "random"` é o pedido do EP02. `null` = corpo inválido. */
export function parseJoinRequest(body: unknown): JoinRequest | null {
  // sem corpo, o adaptador entrega `undefined` ou uma lista vazia
  if (body === undefined || body === null || (Array.isArray(body) && body.length === 0)) return RANDOM
  if (typeof body !== 'object' || Array.isArray(body)) return null
  const { mode, lat, lng, refresh } = body as Record<string, unknown>
  if (mode === undefined || mode === 'random') return RANDOM
  if (mode !== 'nearby' || !isCoordinate(lat, 90) || !isCoordinate(lng, 180)) return null
  return { mode, position: { lat, lng }, isRefresh: refresh === true }
}
