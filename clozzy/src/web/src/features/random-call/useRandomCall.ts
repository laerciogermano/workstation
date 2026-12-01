import { useMutation } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useState } from 'react'
import { apiFetch } from '@/shared/api/client'
import type { Report } from '@/shared/api/types'
import { setRandomCallDisabled } from './availability'
import { setNearbyDisabled, type CallMode } from './callMode'
import { CHAT_MAX_LENGTH, type MatchEnded, type MatchFound, type Peer, type Position } from './contract'
import { createPeer, type PeerLink } from './peer'
import { createSignaling, type Signaling } from './signaling'
import type { LikeChannel, LikeEvent } from './useCallLike'
import { useFaceGatedStream } from './useFaceGatedStream'
import { useGeolocation } from './useGeolocation'
import { mediaAlreadyAllowed, useLocalMedia, type MediaKind } from './useLocalMedia'

export const RESTART_ICE_DELAY_MS = 3_000
export const SOCKET_GRACE_MS = 5_000
export const HIDDEN_LEAVE_MS = 10_000
const JOIN_RETRY_MS = 5_000
/** o hi-fi não pede motivo: a denúncia é feita na própria chamada */
export const REPORT_REASON = 'Denúncia feita durante a chamada'

export type CallState = 'permission' | 'denied' | 'waiting' | 'connecting' | 'connected' | 'stopped'
export type CallProblem = 'offline' | 'rate_limited' | 'other_tab'
export type ChatMessage = { id: number; from: 'me' | 'peer'; text: string }
export type ReportTarget = { matchId: string; frame?: Blob }

export type Call = {
  state: CallState
  matchId: string | null
  peer: Peer | null
  remoteStream: MediaStream | null
  messages: ChatMessage[]
  connectedAt: number | null
  endedAt: number | null
  problem: CallProblem | null
  /** Pessoas próximas: distância do par */
  distanceM: number | null
  canLike: boolean
}

const IDLE: Call = {
  state: 'permission',
  matchId: null,
  peer: null,
  remoteStream: null,
  messages: [],
  connectedAt: null,
  endedAt: null,
  problem: null,
  distanceM: null,
  canLike: false,
}

const isSearching = (state: CallState) => state === 'waiting' || state === 'connecting' || state === 'connected'

type Match = {
  id: string
  link: PeerLink
  hasConnected: boolean
  hasRestarted: boolean
  /** a trilha de vídeo que o par está recebendo */
  video: MediaStreamTrack | undefined
}

/** Máquina da chamada: o único lugar que muda o estado. Fala com o socket e com o WebRTC. */
function createCall(publish: (call: Call) => void) {
  let call = IDLE
  let signaling: Signaling | null = null
  let stream: MediaStream | null = null
  let match: Match | null = null
  let isHiddenTooLong = false
  /** a pessoa está em outra tela, sem par: não entra em fila */
  let isAway = false
  let mode: CallMode = 'random'
  /** só no modo Pessoas próximas: sem posição não há `queue.join` */
  let position: Position | null = null
  const likeListeners = new Set<(event: LikeEvent) => void>()
  /** pedido de fila sem resposta: um segundo `queue.join` derrubaria o par recém-formado */
  let pendingJoin: symbol | null = null
  let nextMessageId = 0
  const timers: Partial<Record<'restart' | 'drop' | 'hidden' | 'retry', number>> = {}

  function update(changes: Partial<Call>) {
    call = { ...call, ...changes }
    publish(call)
  }

  function schedule(name: keyof typeof timers, task: () => void, delay: number) {
    window.clearTimeout(timers[name])
    timers[name] = window.setTimeout(task, delay)
  }

  /** Fecha o par; as mensagens acabam com ele. `keepClock` deixa o tempo parado na tela. */
  function endMatch({ keepClock = false } = {}) {
    window.clearTimeout(timers.restart)
    window.clearTimeout(timers.drop)
    match?.link.close()
    match = null
    update({
      matchId: null,
      peer: null,
      remoteStream: null,
      messages: [],
      distanceM: null,
      canLike: false,
      connectedAt: keepClock ? call.connectedAt : null,
      endedAt: keepClock && call.connectedAt ? Date.now() : null,
    })
  }

  const canQueue = () =>
    call.state === 'waiting' && !match && !isHiddenTooLong && !isAway && Boolean(signaling?.isConnected())

  const nearbyRequest = () => (position ? ({ mode: 'nearby', ...position } as const) : undefined)

  async function join() {
    if (pendingJoin || !signaling || !canQueue()) return
    if (mode === 'nearby' && !position) return
    const request = Symbol()
    pendingJoin = request
    const code = await signaling.join(mode === 'nearby' ? nearbyRequest() : undefined)
    // saiu da fila ou caiu enquanto a resposta vinha
    if (pendingJoin !== request) return
    pendingJoin = null
    if (code === 'random_call_disabled') setRandomCallDisabled(true)
    if (code === 'nearby_disabled') setNearbyDisabled(true)
    if (code === 'rate_limited') update({ state: 'stopped', problem: 'rate_limited' })
    if (code === 'unauthorized') await signaling.refresh()
    if (code === 'timeout') schedule('retry', () => void join(), JOIN_RETRY_MS)
  }

  function leaveQueue() {
    pendingJoin = null
    signaling?.leave()
  }

  function searchAgain() {
    update({ state: 'waiting' })
    void join()
  }

  function onEnded({ matchId }: Pick<MatchEnded, 'matchId'>) {
    if (match?.id !== matchId) return
    endMatch()
    if (call.state !== 'stopped') searchAgain()
  }

  function onPeerState(current: Match, state: RTCPeerConnectionState) {
    if (match !== current) return
    window.clearTimeout(timers.restart)
    if (state === 'connected') {
      if (current.hasConnected) return
      current.hasConnected = true
      update({ state: 'connected', connectedAt: Date.now() })
      void current.link.isRelayed().then((relay) => signaling?.confirm(current.id, relay))
    }
    if (state === 'disconnected' && !current.hasRestarted) {
      schedule(
        'restart',
        () => {
          current.hasRestarted = true
          current.link.restartIce()
        },
        RESTART_ICE_DELAY_MS,
      )
    }
    // caiu depois de conectado e não voltou: próximo par (antes disso, vale o prazo de 8 s da API)
    if (state === 'failed' && current.hasConnected) void skip()
  }

  function onMatch(found: MatchFound) {
    // parou ou saiu enquanto o par se formava: libera a outra pessoa
    if (!stream || !isSearching(call.state)) {
      signaling?.stop(found.matchId)
      return
    }
    // par da fila anterior, formado enquanto o modo trocava
    if ((found.distanceM !== undefined) !== (mode === 'nearby')) {
      signaling?.stop(found.matchId)
      pendingJoin = null
      void join()
      return
    }
    if (match) endMatch()
    const { matchId } = found
    const isCurrent = () => match?.id === matchId
    const link = createPeer({
      role: found.role,
      iceServers: found.iceServers,
      iceTransportPolicy: found.iceTransportPolicy,
      stream,
      events: {
        onSignal: (signal) =>
          void signaling?.signal(matchId, signal).then((code) => {
            if (code === 'not_in_call') onEnded({ matchId })
          }),
        onRemoteStream: (remoteStream) => {
          if (isCurrent()) update({ remoteStream })
        },
        onState: (state) => {
          if (isCurrent() && match) onPeerState(match, state)
        },
        onMessage: (text) => {
          if (isCurrent()) append('peer', text)
        },
      },
    })
    match = { id: matchId, link, hasConnected: false, hasRestarted: false, video: stream.getVideoTracks()[0] }
    update({
      state: 'connecting',
      matchId,
      peer: found.peer,
      distanceM: found.distanceM ?? null,
      canLike: found.likeEnabled === true,
      connectedAt: null,
      endedAt: null,
      problem: null,
    })
  }

  function onLike(type: LikeEvent['type'], matchId: string) {
    if (match?.id === matchId) likeListeners.forEach((listener) => listener({ type, matchId }))
  }

  const likes: LikeChannel = {
    send: (matchId) => signaling?.like(matchId) ?? Promise.resolve('not_in_call'),
    subscribe: (listener) => {
      likeListeners.add(listener)
      return () => {
        likeListeners.delete(listener)
      }
    },
  }

  function append(from: ChatMessage['from'], text: string) {
    update({ messages: [...call.messages, { id: ++nextMessageId, from, text }] })
  }

  function onConnect() {
    window.clearTimeout(timers.drop)
    if (call.problem === 'offline') update({ problem: null })
    void join()
  }

  function onDisconnect(cause: 'replaced' | 'network') {
    pendingJoin = null
    if (cause === 'replaced') {
      if (!isSearching(call.state)) return
      endMatch()
      update({ state: 'stopped', problem: 'other_tab' })
      return
    }
    if (!isSearching(call.state)) return
    if (!match) {
      update({ problem: 'offline' })
      return
    }
    schedule(
      'drop',
      () => {
        endMatch()
        update({ state: 'waiting', problem: 'offline' })
        void join()
      },
      SOCKET_GRACE_MS,
    )
  }

  function onVisibility() {
    window.clearTimeout(timers.hidden)
    if (document.visibilityState === 'hidden') {
      schedule(
        'hidden',
        () => {
          isHiddenTooLong = true
          // sem par: sai da fila, para não parear com quem não está olhando
          if (call.state === 'waiting' && !match) leaveQueue()
        },
        HIDDEN_LEAVE_MS,
      )
      return
    }
    if (!isHiddenTooLong) return
    isHiddenTooLong = false
    void join()
  }

  async function skip() {
    if (!match) return
    const { id } = match
    if ((await signaling?.skip(id)) === 'not_in_call') onEnded({ matchId: id })
  }

  return {
    likes,
    /** liga o socket ao entrar na tela, antes do par */
    mount() {
      signaling = createSignaling({
        onConnect,
        onDisconnect,
        onMatch,
        onEnded,
        onLiked: ({ matchId }) => onLike('liked', matchId),
        onMutualLike: ({ matchId }) => onLike('mutual', matchId),
        onSignal: (message) => {
          if (match?.id === message.matchId) match.link.receive(message)
        },
      })
      document.addEventListener('visibilitychange', onVisibility)
      return () => {
        document.removeEventListener('visibilitychange', onVisibility)
        Object.values(timers).forEach((timer) => window.clearTimeout(timer))
        match?.link.close()
        match = null
        pendingJoin = null
        // a saída de propósito encerra a chamada na API
        signaling?.close()
        signaling = null
        call = IDLE
      }
    },
    start(local: MediaStream) {
      // o que vai ao par é decidido pelo gate de rosto (`useStream`)
      stream ??= local
      update({ state: 'waiting', problem: null })
      signaling?.connect()
      void join()
    },
    deny() {
      update({ state: 'denied' })
    },
    permit() {
      if (call.state === 'denied') update({ state: 'permission' })
    },
    skip,
    stop() {
      if (!isSearching(call.state)) return
      if (match) signaling?.stop(match.id)
      else leaveQueue()
      pendingJoin = null
      endMatch({ keepClock: true })
      update({ state: 'stopped', problem: null })
    },
    resume() {
      if (call.state !== 'stopped') return
      update({ state: 'waiting', connectedAt: null, endedAt: null, problem: null })
      signaling?.connect()
      void join()
    },
    send(text: string) {
      const message = text.trim().slice(0, CHAT_MAX_LENGTH)
      if (!message || !match?.link.send(message)) return false
      append('me', message)
      return true
    },
    /** o que sai para o par, agora e nos próximos; a trilha nova entra sem renegociar */
    useStream(next: MediaStream) {
      stream = next
      const video = next.getVideoTracks()[0]
      if (!match || !video || video === match.video) return
      match.video = video
      void match.link.replaceVideoTrack(video)
    },
    /** trocar de fila encerra o par atual */
    setMode(next: CallMode) {
      if (mode === next) return
      if (match) signaling?.stop(match.id)
      else leaveQueue()
      pendingJoin = null
      endMatch()
      mode = next
      position = null
      if (!isSearching(call.state)) return
      update({ state: 'waiting', problem: null })
      void join()
    },
    /** `null` = sem permissão: sai da fila. A posição nova só atualiza quem já espera. */
    locate(next: Position | null) {
      if (mode !== 'nearby') return
      const hadPosition = position !== null
      position = next
      if (!next) {
        if (!match) leaveQueue()
        return
      }
      if (!hadPosition) {
        void join()
        return
      }
      const request = nearbyRequest()
      if (request && !pendingJoin && canQueue()) void signaling?.join({ ...request, refresh: true })
    },
    setAway(next: boolean) {
      if (isAway === next) return
      isAway = next
      if (!isAway) void join()
    },
  }
}

function sendReport({ matchId, frame }: ReportTarget) {
  const body = new FormData()
  body.append('matchId', matchId)
  body.append('reason', REPORT_REASON)
  if (frame) body.append('frame', frame, 'frame.jpg')
  return apiFetch<Report>('/v1/random-call/reports', { method: 'POST', body })
}

type Options = {
  mode?: CallMode
  /** a pessoa está em outra tela */
  isAway?: boolean
}

export function useRandomCall({ mode = 'random', isAway = false }: Options = {}) {
  const [call, setCall] = useState(IDLE)
  const [machine] = useState(() => createCall(setCall))
  const media = useLocalMedia()
  const { gatedStream } = useFaceGatedStream(media.stream, { enabled: !media.isCameraOff })
  const outgoingVideo = gatedStream?.getVideoTracks()[0]
  const location = useGeolocation({ enabled: mode === 'nearby' })
  const requestOnEntry = useEffectEvent(() => media.request())
  /** enquanto consulta se a permissão já existe: a caixa ainda não aparece */
  const [isProbing, setProbing] = useState(true)
  const report = useMutation({ mutationFn: sendReport })

  useEffect(() => machine.mount(), [machine])
  useEffect(() => machine.setAway(isAway), [machine, isAway])
  useEffect(() => machine.setMode(mode), [machine, mode])
  useEffect(() => machine.locate(location.position), [machine, location.position])
  // a trilha muda dentro do mesmo `MediaStream` quando a câmera é invertida
  useEffect(() => {
    if (gatedStream) machine.useStream(gatedStream)
  }, [machine, gatedStream, outgoingVideo])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        if (!(await mediaAlreadyAllowed())) return
        const stream = await requestOnEntry()
        if (!alive) return
        if (stream) machine.start(stream)
        else machine.deny()
      } finally {
        if (alive) setProbing(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [machine])

  return {
    ...call,
    media,
    /** o que a prévia mostra e o par recebe */
    outgoingStream: gatedStream,
    /** o gate de rosto está mandando o preto (RN-18) */
    isFaceHidden: gatedStream !== media.stream,
    mode,
    location,
    likes: machine.likes,
    isProbing,
    /** pede o que falta e entra na fila */
    start: async () => {
      const stream = await media.request()
      if (stream) machine.start(stream)
      else machine.deny()
    },
    allow: async (kind: MediaKind) => {
      if (await media.request([kind])) machine.permit()
      else machine.deny()
    },
    skip: () => void machine.skip(),
    stop: machine.stop,
    resume: machine.resume,
    send: machine.send,
    switchCamera: async () => (await media.switchCamera()) !== null,
    report,
  }
}
