import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { endLocalSession } from '@/shared/auth/session'
import { dismissToast } from '@/shared/ui/toastStore'
import { server } from './server'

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
})
afterAll(() => server.close())
