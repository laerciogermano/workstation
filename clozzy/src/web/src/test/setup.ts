import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { setRandomCallDisabled } from '@/features/random-call/availability'
import { endLocalSession } from '@/shared/auth/session'
import { dismissToast } from '@/shared/ui/toastStore'
import { calls, createFakePeer, createFakeSignaling } from './call'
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
})
afterAll(() => server.close())
