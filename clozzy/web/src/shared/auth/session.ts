import { request } from '@/shared/api/http'
import type { SessionResponse } from '@/shared/api/types'
import { clientUuidStore, signedOutStore, tokenStore } from './stores'

let pending: Promise<SessionResponse | null> | null = null

async function createSession(reactivate: boolean) {
  const response = await request<SessionResponse>('/v1/sessions', {
    method: 'POST',
    body: JSON.stringify({ clientUuid: clientUuidStore.getOrCreate(), reactivate }),
  })
  if (signedOutStore.get()) return null
  tokenStore.set(response.accessToken)
  return response
}

/** Abre ou renova a sessão. Chamadas simultâneas dividem o mesmo request. `null` = saiu. */
export function ensureSession(): Promise<SessionResponse | null> {
  if (signedOutStore.get()) return Promise.resolve(null)
  pending ??= createSession(false).finally(() => {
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

/**
 * F01: botão "entrar" / reativar.
 * Com `reactivate` não reaproveita request pendente. Falhou: caller chama `endLocalSession`.
 */
export async function signIn({ reactivate = false } = {}): Promise<SessionResponse> {
  signedOutStore.clear()
  if (reactivate) {
    const response = await createSession(true)
    if (!response) throw new Error('signed_out')
    return response
  }
  const response = await ensureSession()
  if (!response) throw new Error('signed_out')
  return response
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
