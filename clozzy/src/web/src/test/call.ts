import { act } from '@testing-library/react'
import { vi } from 'vitest'
import type { MatchFound } from '@/features/random-call/contract'
import type { PeerEvents, PeerLink } from '@/features/random-call/peer'
import type { AckResult, Signaling, SignalingHandlers } from '@/features/random-call/signaling'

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

export const calls = {
  signalings: [] as ReturnType<typeof createFakeSignaling>[],
  peers: [] as ReturnType<typeof createFakePeer>[],
  reset() {
    this.signalings.length = 0
    this.peers.length = 0
  },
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
