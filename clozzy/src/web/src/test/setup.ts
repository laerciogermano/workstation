import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { setRandomCallDisabled } from '@/features/random-call/availability'
import { setCallMode, setNearbyDisabled } from '@/features/random-call/callMode'
import { endLocalSession } from '@/shared/auth/session'
import { dismissToast } from '@/shared/ui/toastStore'
import { calls, createFakeFaceWatch, createFakePeer, createFakeSignaling, FakeMediaStream } from './call'
import { server } from './server'

vi.mock('@/features/random-call/signaling', () => ({
  createSignaling: (handlers: Parameters<typeof createFakeSignaling>[0]) => {
    const fake = createFakeSignaling(handlers)
    calls.signalings.push(fake)
    return fake
  },
}))
vi.mock('@/features/random-call/peer', () => ({
  createPeer: (options: { events: Parameters<typeof createFakePeer>[0] }) => {
    const fake = createFakePeer(options.events, options)
    calls.peers.push(fake)
    return fake
  },
}))

vi.mock('@/features/random-call/watchFace', () => ({
  watchFace: (options: Parameters<typeof createFakeFaceWatch>[0]) => {
    const fake = createFakeFaceWatch(options)
    calls.faces.push(fake)
    return fake.stop
  },
}))
vi.mock('@/features/random-call/blackTrack', () => ({
  createBlackTrack: () => {
    const cover = { track: { kind: 'video', enabled: true } as MediaStreamTrack, stop: vi.fn() }
    calls.covers.push(cover)
    return cover
  },
}))

/** O jsdom não tem `showModal`. */
function polyfillDialog() {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}

/** O jsdom não tem `matchMedia`: os testes valem como celular. */
function polyfillMatchMedia() {
  window.matchMedia = (media) =>
    ({ media, matches: true, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList
}

beforeAll(() => {
  polyfillDialog()
  polyfillMatchMedia()
  vi.stubGlobal('MediaStream', FakeMediaStream)
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  // zera o token em memória antes de limpar o armazenamento
  endLocalSession()
  dismissToast()
  localStorage.clear()
  calls.reset()
  setRandomCallDisabled(false)
  setNearbyDisabled(false)
  setCallMode('random')
})
afterAll(() => server.close())
