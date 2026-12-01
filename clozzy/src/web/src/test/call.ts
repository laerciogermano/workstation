import { act } from '@testing-library/react'
import { vi } from 'vitest'
import type { MatchFound } from '@/features/random-call/contract'
import type { PeerEvents, PeerLink } from '@/features/random-call/peer'
import type { AckResult, Signaling, SignalingHandlers } from '@/features/random-call/signaling'
import type { watchFace } from '@/features/random-call/watchFace'

/** Socket e WebRTC de mentira: o jsdom não tem nenhum dos dois. */
export function createFakeSignaling(handlers: SignalingHandlers) {
  let isConnected = true
  const signaling = {
    isConnected: () => isConnected,
    connect: vi.fn(),
    refresh: vi.fn(() => Promise.resolve()),
    join: vi.fn((): Promise<AckResult> => Promise.resolve(undefined)),
    leave: vi.fn(),
    signal: vi.fn((): Promise<AckResult> => Promise.resolve(undefined)),
    confirm: vi.fn(),
    skip: vi.fn((): Promise<AckResult> => Promise.resolve(undefined)),
    stop: vi.fn(),
    like: vi.fn((): Promise<AckResult> => Promise.resolve(undefined)),
    close: vi.fn(),
  } satisfies Signaling
  return {
    ...signaling,
    handlers,
    drop() {
      isConnected = false
      act(() => handlers.onDisconnect('network'))
    },
    reconnect() {
      isConnected = true
      act(() => handlers.onConnect())
    },
  }
}

export function createFakePeer(events: PeerEvents, options: object) {
  const link = {
    receive: vi.fn(),
    send: vi.fn(() => true),
    replaceVideoTrack: vi.fn(() => Promise.resolve()),
    restartIce: vi.fn(),
    isRelayed: vi.fn(() => Promise.resolve(false)),
    close: vi.fn(),
  } satisfies PeerLink
  return { ...link, events, options }
}

/** O detector de rosto de mentira: o teste diz o que ele "viu". */
export function createFakeFaceWatch({ camera, wasPresent, onPresence }: Parameters<typeof watchFace>[0]) {
  return { camera, wasPresent, see: (isPresent: boolean | null) => act(() => onPresence(isPresent)), stop: vi.fn() }
}

export const calls = {
  signalings: [] as ReturnType<typeof createFakeSignaling>[],
  peers: [] as ReturnType<typeof createFakePeer>[],
  faces: [] as ReturnType<typeof createFakeFaceWatch>[],
  covers: [] as { track: MediaStreamTrack; stop: () => void }[],
  reset() {
    this.signalings.length = 0
    this.peers.length = 0
    this.faces.length = 0
    this.covers.length = 0
  },
}

/** A leitura de rosto em andamento. */
export function faceWatch() {
  const current = calls.faces.at(-1)
  if (!current) throw new Error('sem leitura de rosto')
  return current
}

/** O socket e o par em uso. */
export function signaling() {
  const current = calls.signalings.at(-1)
  if (!current) throw new Error('sem socket')
  return current
}

export function peer() {
  const current = calls.peers.at(-1)
  if (!current) throw new Error('sem par')
  return current
}

export const found = (extra: Partial<MatchFound> = {}): MatchFound => ({
  matchId: 'match-1',
  role: 'offer',
  peer: { name: 'Ana Júlia', city: 'Curitiba' },
  iceServers: [],
  ...extra,
})

export const receiveMatch = (extra: Partial<MatchFound> = {}) => act(() => signaling().handlers.onMatch(found(extra)))
export const connectPeer = () => act(async () => peer().events.onState('connected'))
export const receiveMessage = (text: string) => act(() => peer().events.onMessage(text))
export const endMatch = (matchId = 'match-1') =>
  act(() => signaling().handlers.onEnded({ matchId, reason: 'skipped' }))

type FakeTrack = { kind: string; enabled: boolean; stop: () => void }

function fakeStream(tracks: FakeTrack[]) {
  const own: FakeTrack[] = [...tracks]
  return {
    getTracks: () => own,
    getVideoTracks: () => own.filter((track) => track.kind === 'video'),
    getAudioTracks: () => own.filter((track) => track.kind === 'audio'),
    addTrack: (track: FakeTrack) => own.push(track),
    removeTrack: (track: FakeTrack) => {
      const index = own.indexOf(track)
      if (index >= 0) own.splice(index, 1)
    },
  }
}

/** `getUserMedia` que entrega trilhas falsas; `refuse` simula a pessoa negando. */
export function fakeMedia({
  refuse,
  permission = 'prompt',
}: { refuse?: string; permission?: PermissionState } = {}) {
  const tracks: FakeTrack[] = []
  const getUserMedia = vi.fn((constraints: MediaStreamConstraints) => {
    if (refuse) return Promise.reject(new DOMException('recusado', refuse))
    const added = [constraints.video ? 'video' : null, constraints.audio ? 'audio' : null]
      .filter((kind) => kind !== null)
      .map((kind) => ({ kind, enabled: true, stop: vi.fn() }))
    tracks.push(...added)
    return Promise.resolve(fakeStream(added))
  })
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
  Object.defineProperty(navigator, 'permissions', {
    configurable: true,
    value: { query: vi.fn(async () => ({ state: permission })) },
  })
  return { getUserMedia, tracks }
}

/** O jsdom não tem `MediaStream`. */
export class FakeMediaStream {
  constructor(private readonly tracks: FakeTrack[] = []) {}
  getTracks = () => this.tracks
  getVideoTracks = () => this.tracks.filter((track) => track.kind === 'video')
  getAudioTracks = () => this.tracks.filter((track) => track.kind === 'audio')
}

type LocationAnswer = { lat: number; lng: number } | { code: 1 | 2 | 3 }

/** `navigator.geolocation` que responde na hora; `answer` pode mudar durante o teste. */
export function fakeLocation(answer: LocationAnswer = { lat: -25.4284, lng: -49.2733 }) {
  const location = {
    answer,
    getCurrentPosition: vi.fn((success: PositionCallback, failure: PositionErrorCallback) => {
      const current = location.answer
      if ('code' in current) failure({ code: current.code } as GeolocationPositionError)
      else success({ coords: { latitude: current.lat, longitude: current.lng } } as GeolocationPosition)
    }),
  }
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: location })
  return location
}
