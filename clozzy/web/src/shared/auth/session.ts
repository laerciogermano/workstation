import { request } from '@/shared/api/http'
import type { SessionResponse } from '@/shared/api/types'
import { clientUuidStore, signedOutStore, tokenStore } from './stores'

let pending: Promise<SessionResponse | null> | null = null

async function createSession() {
  const response = await request<SessionResponse>('/v1/sessions', {
    method: 'POST',
    body: JSON.stringify({ clientUuid: clientUuidStore.getOrCreate(), reactivate: false }),
  })
  if (signedOutStore.get()) return null // saiu enquanto a requisição estava no ar
  tokenStore.set(response.accessToken)
  return response
}

/** Abre ou renova a sessão. Chamadas simultâneas dividem o mesmo request. `null` = saiu. */
export function ensureSession(): Promise<SessionResponse | null> {
  if (signedOutStore.get()) return Promise.resolve(null)
  pending ??= createSession().finally(() => {
    pending = null
  })
  return pending
}

/** F05: sair e desativar mantêm o UUID; excluir usa `forgetDevice`. */
export function endLocalSession({ forgetDevice = false } = {}) {
  signedOutStore.set()
  tokenStore.clear()
  if (forgetDevice) clientUuidStore.clear()
}

/** F01: botão "entrar". */
export function signIn() {
  signedOutStore.clear()
}

/** Avisa quando outra aba grava `signedOut` e descarta o JWT desta. Devolve o cancelamento. */
export function watchSignOut(onSignOut: () => void) {
  const listener = (event: StorageEvent) => {
    if (event.key !== signedOutStore.key || !signedOutStore.get()) return
    tokenStore.clear()
    onSignOut()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
