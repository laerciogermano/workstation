import type { Peer } from './contract'

export const peerName = (peer: Peer) => peer.name || 'Sem nome'
