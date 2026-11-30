import type { Socket } from 'socket.io'
import type { IceConfig } from './ice.service.js'
import type { EndReason } from './match-registry.js'
import type { SignalPayload } from './signal-payload.js'

export type Peer = { name: string; city?: string; avatarUrl?: string }

export type MatchFound = { matchId: string; role: 'offer' | 'answer'; peer: Peer } & IceConfig

export type MatchEnded = { matchId: string; reason: EndReason }

export type AckError = 'validation_error' | 'unauthorized' | 'random_call_disabled' | 'not_in_call' | 'rate_limited'
export type Ack = { code?: AckError }

export type ServerEvents = {
  'match.found': (found: MatchFound) => void
  'match.ended': (ended: MatchEnded) => void
  signal: (signal: SignalPayload) => void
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
