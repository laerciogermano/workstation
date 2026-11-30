/** Contrato do socket de `clozzy/src/api/src/random-call`. */
export type Peer = { name: string; city?: string; avatarUrl?: string }

export type MatchFound = {
  matchId: string
  role: 'offer' | 'answer'
  peer: Peer
  iceServers: RTCIceServer[]
  iceTransportPolicy?: 'relay'
}

export type EndReason = 'skipped' | 'stopped' | 'reported' | 'timeout' | 'disconnected'

export type MatchEnded = { matchId: string; reason: EndReason }

export type Signal = { description: RTCSessionDescriptionInit } | { candidate: RTCIceCandidateInit | null }

export type SignalMessage = Signal & { matchId: string }

export type AckError = 'validation_error' | 'unauthorized' | 'random_call_disabled' | 'not_in_call' | 'rate_limited'

export const CHAT_MAX_LENGTH = 500
