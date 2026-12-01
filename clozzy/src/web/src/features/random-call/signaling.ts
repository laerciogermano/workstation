import { io, type Socket } from 'socket.io-client'
import { getAccessToken, renewSession } from '@/shared/auth/session'
import type {
  AckError,
  CallLiked,
  MatchEnded,
  MatchFound,
  NearbyJoin,
  Signal,
  SignalMessage,
} from './contract'

/** reconexão espalhada: atraso aleatório de 0 a 10 s */
const RECONNECT = { reconnectionDelay: 5_000, reconnectionDelayMax: 10_000, randomizationFactor: 1 }
const ACK_TIMEOUT_MS = 5_000

export type SignalingHandlers = {
  onConnect: () => void
  /** `replaced`: a mesma conta abriu o Random Call em outra aba */
  onDisconnect: (cause: 'replaced' | 'network') => void
  onMatch: (found: MatchFound) => void
  onSignal: (message: SignalMessage) => void
  onEnded: (ended: MatchEnded) => void
  onLiked: (liked: CallLiked) => void
  onMutualLike: (liked: Pick<CallLiked, 'matchId'>) => void
}

export type AckResult = AckError | 'timeout' | undefined

export type Signaling = {
  isConnected: () => boolean
  connect: () => void
  /** abre sessão nova e volta a se ligar (a API recusou o token) */
  refresh: () => Promise<void>
  /** sem argumento, a fila do mundo todo */
  join: (nearby?: NearbyJoin) => Promise<AckResult>
  leave: () => void
  signal: (matchId: string, signal: Signal) => Promise<AckResult>
  confirm: (matchId: string, relay: boolean) => void
  skip: (matchId: string) => Promise<AckResult>
  stop: (matchId: string) => void
  like: (matchId: string) => Promise<AckResult>
  close: () => void
}

type ServerEvents = {
  'match.found': (found: MatchFound) => void
  'match.ended': (ended: MatchEnded) => void
  signal: (message: SignalMessage) => void
  'call.liked': (liked: CallLiked) => void
  'call.mutual_like': (liked: Pick<CallLiked, 'matchId'>) => void
}

type ClientEvents = Record<string, (...args: unknown[]) => void>

export function createSignaling(handlers: SignalingHandlers): Signaling {
  let hasRefreshed = false
  let retry: number | undefined
  // mesma origem; o token vai no corpo do handshake, nunca na URL
  const socket: Socket<ServerEvents, ClientEvents> = io({
    transports: ['websocket'],
    auth: (send) => send({ token: getAccessToken() }),
    forceNew: true,
    ...RECONNECT,
  })

  async function request(event: string, body?: object): Promise<AckResult> {
    const timed = socket.timeout(ACK_TIMEOUT_MS)
    try {
      const ack = (await (body ? timed.emitWithAck(event, body) : timed.emitWithAck(event))) as unknown
      return (ack as { code?: AckError } | undefined)?.code
    } catch {
      return 'timeout'
    }
  }

  async function refresh() {
    socket.disconnect()
    try {
      if (await renewSession(getAccessToken())) socket.connect()
    } catch {
      // sem sessão nova (rede ou conta desativada): tenta de novo mais tarde
      reconnectLater()
    }
  }

  /** O servidor recusou o handshake: o socket.io não repete sozinho. */
  function reconnectLater() {
    window.clearTimeout(retry)
    retry = window.setTimeout(() => socket.connect(), Math.random() * RECONNECT.reconnectionDelayMax)
  }

  socket.on('connect', () => {
    hasRefreshed = false
    handlers.onConnect()
  })
  socket.on('connect_error', (error: Error & { data?: { code?: string } }) => {
    if (socket.active) return
    if (error.data?.code === 'unauthorized' && !hasRefreshed) {
      hasRefreshed = true
      void refresh()
      return
    }
    reconnectLater()
  })
  socket.on('disconnect', (reason) => {
    if (reason === 'io client disconnect') return
    handlers.onDisconnect(reason === 'io server disconnect' ? 'replaced' : 'network')
  })
  socket.on('match.found', handlers.onMatch)
  socket.on('match.ended', handlers.onEnded)
  socket.on('signal', handlers.onSignal)
  socket.on('call.liked', handlers.onLiked)
  socket.on('call.mutual_like', handlers.onMutualLike)

  return {
    isConnected: () => socket.connected,
    connect: () => {
      if (!socket.active) socket.connect()
    },
    refresh,
    join: (nearby) => request('queue.join', nearby),
    // desconectado, o servidor já tirou a conta da fila
    leave: () => {
      if (socket.connected) socket.emit('queue.leave')
    },
    signal: (matchId, signal) => request('signal', { matchId, ...signal }),
    confirm: (matchId, relay) => void socket.emit('call.connected', { matchId, relay }),
    skip: (matchId) => request('call.skip', { matchId }),
    stop: (matchId) => void socket.emit('call.stop', { matchId }),
    like: (matchId) => request('call.like', { matchId }),
    close: () => {
      window.clearTimeout(retry)
      socket.removeAllListeners()
      socket.disconnect()
    },
  }
}
