import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '@/shared/api/client'
import type { Report } from '@/shared/api/types'
import { setRandomCallDisabled } from './availability'
import { CHAT_MAX_LENGTH, type MatchEnded, type MatchFound, type Peer } from './contract'
import { createPeer, type PeerLink } from './peer'
import { createSignaling, type Signaling } from './signaling'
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
}

const isSearching = (state: CallState) => state === 'waiting' || state === 'connecting' || state === 'connected'

type Match = { id: string; link: PeerLink; hasConnected: boolean; hasRestarted: boolean }

/** Máquina da chamada: o único lugar que muda o estado. Fala com o socket e com o WebRTC. */
function createCall(publish: (call: Call) => void) {
  let call = IDLE
  let signaling: Signaling | null = null
  let stream: MediaStream | null = null
  let match: Match | null = null
  let isHiddenTooLong = false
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
      connectedAt: keepClock ? call.connectedAt : null,
      endedAt: keepClock && call.connectedAt ? Date.now() : null,
    })
  }

  async function join() {
    if (call.state !== 'waiting' || match || pendingJoin || isHiddenTooLong || !signaling?.isConnected()) return
    const request = Symbol()
    pendingJoin = request
    const code = await signaling.join()
    // saiu da fila ou caiu enquanto a resposta vinha
    if (pendingJoin !== request) return
    pendingJoin = null
    if (code === 'random_call_disabled') setRandomCallDisabled(true)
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
    match = { id: matchId, link, hasConnected: false, hasRestarted: false }
    update({ state: 'connecting', matchId, peer: found.peer, connectedAt: null, endedAt: null, problem: null })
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
    /** liga o socket ao entrar na tela, antes do par */
    mount() {
      signaling = createSignaling({
        onConnect,
        onDisconnect,
        onMatch,
        onEnded,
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
      stream = local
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
    /** envia a trilha nova ao par atual; sem par, só a prévia muda */
    replaceVideo(track: MediaStreamTrack) {
      void match?.link.replaceVideoTrack(track)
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

export function useRandomCall() {
  const [call, setCall] = useState(IDLE)
  const [machine] = useState(() => createCall(setCall))
  const media = useLocalMedia()
  const mediaRef = useRef(media)
  mediaRef.current = media
  /** enquanto consulta se a permissão já existe: a caixa ainda não aparece */
  const [isProbing, setProbing] = useState(true)
  const report = useMutation({ mutationFn: sendReport })

  useEffect(() => machine.mount(), [machine])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        if (!(await mediaAlreadyAllowed())) return
        const stream = await mediaRef.current.request()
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
    switchCamera: async () => {
      const track = await media.switchCamera()
      if (track) machine.replaceVideo(track)
      return track !== null
    },
    report,
  }
}
