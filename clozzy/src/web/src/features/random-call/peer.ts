import { CHAT_MAX_LENGTH, type Signal } from './contract'

const MAX_BITRATE = 600_000
const MAX_FRAMERATE = 24

export type PeerEvents = {
  onSignal: (signal: Signal) => void
  onRemoteStream: (stream: MediaStream) => void
  onState: (state: RTCPeerConnectionState) => void
  onMessage: (text: string) => void
}

type Options = {
  role: 'offer' | 'answer'
  iceServers: RTCIceServer[]
  iceTransportPolicy?: RTCIceTransportPolicy
  stream: MediaStream
  events: PeerEvents
}

export type PeerLink = {
  receive: (signal: Signal) => void
  /** `false` = o canal ainda não abriu */
  send: (text: string) => boolean
  /** troca a trilha de vídeo enviada, sem renegociar o SDP */
  replaceVideoTrack: (track: MediaStreamTrack) => Promise<void>
  restartIce: () => void
  isRelayed: () => Promise<boolean>
  close: () => void
}

/** Uma `RTCPeerConnection` por par, com trickle ICE e o chat no DataChannel. */
export function createPeer({ role, iceServers, iceTransportPolicy = 'all', stream, events }: Options): PeerLink {
  const connection = new RTCPeerConnection({ iceServers, iceTransportPolicy })
  /** candidatos que chegaram antes da descrição */
  const early: (RTCIceCandidateInit | null)[] = []
  let channel: RTCDataChannel | undefined
  let chain = Promise.resolve()
  let isClosed = false

  /** Uma negociação de cada vez. Só o nome do erro vai para o console: o SDP não. */
  function enqueue(task: () => Promise<void>) {
    chain = chain
      .then(() => (isClosed ? undefined : task()))
      .catch((error: unknown) => {
        if (!isClosed) console.warn('webrtc', error instanceof Error ? error.name : 'erro')
      })
  }

  /** Cria a offer ou a answer, conforme o estado, e a envia. */
  async function describe() {
    await connection.setLocalDescription()
    const description = connection.localDescription
    if (description) events.onSignal({ description: { type: description.type, sdp: description.sdp } })
  }

  const addCandidate = (candidate: RTCIceCandidateInit | null) => connection.addIceCandidate(candidate ?? undefined)

  function listen(next: RTCDataChannel) {
    channel = next
    next.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (typeof data === 'string' && data.length <= CHAT_MAX_LENGTH) events.onMessage(data)
    }
  }

  async function limitVideo() {
    const senders = connection.getSenders().filter((sender) => sender.track?.kind === 'video')
    await Promise.all(
      senders.map((sender) => {
        const parameters = sender.getParameters()
        const encodings = parameters.encodings?.length ? parameters.encodings : [{}]
        parameters.encodings = encodings.map((encoding) => ({
          ...encoding,
          maxBitrate: MAX_BITRATE,
          maxFramerate: MAX_FRAMERATE,
        }))
        return sender.setParameters(parameters)
      }),
    )
  }

  stream.getTracks().forEach((track) => connection.addTrack(track, stream))
  connection.onicecandidate = ({ candidate }) => events.onSignal({ candidate: candidate?.toJSON() ?? null })
  connection.ontrack = ({ streams }) => {
    if (streams[0]) events.onRemoteStream(streams[0])
  }
  connection.onconnectionstatechange = () => {
    if (connection.connectionState === 'connected') enqueue(limitVideo)
    events.onState(connection.connectionState)
  }
  if (role === 'offer') {
    listen(connection.createDataChannel('chat'))
    enqueue(describe)
  } else {
    connection.ondatachannel = (event) => listen(event.channel)
  }

  return {
    receive: (signal) =>
      enqueue(async () => {
        if ('candidate' in signal) {
          if (connection.remoteDescription) await addCandidate(signal.candidate)
          else early.push(signal.candidate)
          return
        }
        await connection.setRemoteDescription(signal.description)
        for (const candidate of early.splice(0)) await addCandidate(candidate)
        if (signal.description.type === 'offer') await describe()
      }),
    send: (text) => {
      if (channel?.readyState !== 'open') return false
      channel.send(text)
      return true
    },
    replaceVideoTrack: async (track) => {
      if (isClosed) return
      const sender = connection.getSenders().find((entry) => entry.track?.kind === 'video')
      if (sender) await sender.replaceTrack(track)
    },
    // só quem criou a offer renegocia: os dois ao mesmo tempo colidiriam
    restartIce: () => {
      if (role !== 'offer') return
      enqueue(async () => {
        connection.restartIce()
        await describe()
      })
    },
    isRelayed: async () => isRelayed(await connection.getStats()),
    close: () => {
      isClosed = true
      connection.onicecandidate = null
      connection.ontrack = null
      connection.onconnectionstatechange = null
      channel?.close()
      connection.close()
    },
  }
}

type Stats = Record<string, unknown>

/** O par de candidatos em uso passa pelo TURN? */
function isRelayed(report: RTCStatsReport): boolean {
  const all: Stats[] = []
  report.forEach((entry: Stats) => all.push(entry))
  const selectedId = all.find((entry) => entry.type === 'transport')?.selectedCandidatePairId
  const pair =
    all.find((entry) => entry.id === selectedId) ??
    all.find((entry) => entry.type === 'candidate-pair' && entry.selected === true)
  if (!pair) return false
  const ends = [pair.localCandidateId, pair.remoteCandidateId]
  return all.some((entry) => ends.includes(entry.id) && entry.candidateType === 'relay')
}
