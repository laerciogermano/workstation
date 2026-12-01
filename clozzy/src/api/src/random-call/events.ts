import type { Socket } from 'socket.io'
import type { IceConfig } from './ice.service.js'
import type { EndReason } from './match-registry.js'
import type { SignalPayload } from './signal-payload.js'

export type Peer = { name: string; city?: string; avatarUrl?: string }

export type MatchFound = {
  matchId: string
  role: 'offer' | 'answer'
  peer: Peer
  /** Pessoas próximas: metros em passos de 100; `0` = a menos de 100 m */
  distanceM?: number
  /** presente quando a API aceita `call.like` */
  likeEnabled?: true
} & IceConfig

export type MatchEnded = { matchId: string; reason: EndReason }

export type CallLiked = { matchId: string; fromPublicId: string }
export type CallMutualLike = { matchId: string }

export type AckError =
  | 'validation_error'
  | 'unauthorized'
  | 'random_call_disabled'
  | 'nearby_disabled'
  | 'like_disabled'
  | 'already_liked'
  | 'not_in_call'
  | 'rate_limited'
export type Ack = { code?: AckError }

export type ServerEvents = {
  'match.found': (found: MatchFound) => void
  'match.ended': (ended: MatchEnded) => void
  signal: (signal: SignalPayload) => void
  'call.liked': (liked: CallLiked) => void
  'call.mutual_like': (liked: CallMutualLike) => void
}

/** estado de uma conexão, lido uma vez no handshake */
export type Client = {
  accountId: string
  publicId: string
  peer: Peer
  loadedAt: number
  region: string
  excluded: Set<string>
  /** muda a cada pedido de fila ou de saída: o `join` atrasado não vale mais */
  queueRequest: number
}

/** O que chega do navegador é `unknown`: cada manipulador confere o corpo. */
export type CallSocket = Socket<Record<string, never>, ServerEvents, Record<string, never>, { client: Client }>
