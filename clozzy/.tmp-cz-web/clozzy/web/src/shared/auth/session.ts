import { request } from '@/shared/api/http'
import type { SessionResponse } from '@/shared/api/types'
import { signedOutStore } from './stores'

function withLock<T>(task: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return task()
  return navigator.locks.request('clozzy.session', () => task()) as Promise<T>
}

function postSession(reactivate: boolean) {
  return request<SessionResponse>('/v1/sessions', {
    method: 'POST',
    body: JSON.stringify({ meta: {}, body: { reactivate } }),
  })
}

/** Abre a sessão. `null` = a pessoa saiu deste aparelho. */
export function ensureSession(): Promise<SessionResponse | null> {
  if (signedOutStore.get()) return Promise.resolve(null)
  return withLock(async () => {
    if (signedOutStore.get()) return null
    return postSession(false)
  })
}

export function endLocalSession() {
  signedOutStore.set()
}

/** Entrar de novo. Com `reactivate` não reaproveita a chamada pendente. */
export async function signIn({ reactivate = false } = {}): Promise<SessionResponse> {
  signedOutStore.clear()
  try {
    if (reactivate) return await postSession(true)
    const response = await ensureSession()
    if (!response) throw new Error('signed_out')
    return response
  } catch (error) {
    if (reactivate) endLocalSession()
    throw error
  }
}

export function signInWithBadge({ code, reactivate = false }: { code: string; reactivate?: boolean }) {
  signedOutStore.clear()
  return request<SessionResponse>('/v1/sessions/badge', {
    method: 'POST',
    body: JSON.stringify({ meta: {}, body: { code, reactivate } }),
  })
}

/** Outra aba gravou a saída. */
export function watchSignOut(onSignOut: () => void) {
  const listener = (event: StorageEvent) => {
    if (event.key !== signedOutStore.key || !signedOutStore.get()) return
    onSignOut()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
