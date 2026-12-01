/** Contrato do socket de `clozzy/src/api/src/random-call`. */
export type Peer = { name: string; city?: string; avatarUrl?: string }

export type MatchFound = {
  matchId: string
  role: 'offer' | 'answer'
  peer: Peer
  iceServers: RTCIceServer[]
  iceTransportPolicy?: 'relay'
  /** Pessoas próximas: metros em passos de 100; `0` = a menos de 100 m */
  distanceM?: number
  /** a API aceita `call.like` */
  likeEnabled?: true
}

export type Position = { lat: number; lng: number }

/** `queue.join` do modo Pessoas próximas. Sem corpo, é a fila do mundo todo. */
export type NearbyJoin = Position & { mode: 'nearby'; refresh?: true }

export type EndReason = 'skipped' | 'stopped' | 'reported' | 'timeout' | 'disconnected'

export type MatchEnded = { matchId: string; reason: EndReason }

export type Signal = { description: RTCSessionDescriptionInit } | { candidate: RTCIceCandidateInit | null }

export type SignalMessage = Signal & { matchId: string }

export type CallLiked = { matchId: string; fromPublicId: string }

export type AckError =
  | 'validation_error'
  | 'unauthorized'
  | 'random_call_disabled'
  | 'nearby_disabled'
  | 'like_disabled'
  | 'already_liked'
  | 'not_in_call'
  | 'rate_limited'

export const CHAT_MAX_LENGTH = 500
