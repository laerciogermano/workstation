import { request } from '@/shared/api/http'
import type { Session, SessionResponse } from '@/shared/api/types'
import { deviceTokenStore, signedOutStore } from './stores'

/** Token de acesso: só em memória (D30). */
let accessToken: string | null = null
let pending: Promise<Session | null> | null = null

export const getAccessToken = () => accessToken

/** Duas abas não criam duas contas (D34). */
function withLock<T>(task: () => Promise<T>): Promise<T> {
  if (!('locks' in navigator)) return task()
  return navigator.locks.request('clozzy.session', task)
}

function keep({ accessToken: access, deviceToken, ...session }: SessionResponse): Session {
  accessToken = access
  deviceTokenStore.set(deviceToken)
  return session
}

function post(path: string, body: object) {
  return request<SessionResponse>(path, {
    method: 'POST',
    body: JSON.stringify({ ...body, deviceToken: deviceTokenStore.get() }),
  })
}

function openSession(reactivate: boolean): Promise<Session | null> {
  return withLock(async () => {
    if (signedOutStore.get()) return null
    const response = await post('/v1/sessions', { reactivate })
    // outra aba pode ter saído enquanto a chamada ia
    return signedOutStore.get() ? null : keep(response)
  })
}

/** Abre a sessão, reaproveitando a chamada pendente. `null` = a pessoa saiu deste aparelho. */
export function ensureSession(): Promise<Session | null> {
  if (signedOutStore.get()) return Promise.resolve(null)
  pending ??= openSession(false).finally(() => {
    pending = null
  })
  return pending
}

/** Depois de um 401: abre outra só se ninguém já trocou o token recusado. */
export async function renewSession(refused: string | null): Promise<boolean> {
  if (accessToken && accessToken !== refused) return true
  return (await ensureSession()) !== null
}

/** Sair deste aparelho: o token do aparelho fica. */
export function endLocalSession(): void {
  signedOutStore.set()
  accessToken = null
}

/** Conta excluída: a próxima entrada cria outra. */
export function forgetDevice(): void {
  deviceTokenStore.clear()
}

/** Entrar de novo. Com `reactivate` não reaproveita a chamada pendente (D10). */
export async function signIn({ reactivate = false } = {}): Promise<Session> {
  signedOutStore.clear()
  try {
    const session = await (reactivate ? openSession(true) : ensureSession())
    if (!session) throw new Error('signed_out')
    return session
  } catch (error) {
    if (reactivate) endLocalSession()
    throw error
  }
}

/** F07. O marcador de saída só cai se o crachá abrir a conta. */
export function signInWithBadge({ code, reactivate = false }: { code: string; reactivate?: boolean }): Promise<Session> {
  return withLock(async () => {
    const response = await post('/v1/sessions/badge', { code, reactivate })
    signedOutStore.clear()
    return keep(response)
  })
}

/** Saída ou entrada feita em outra aba. */
export function watchSignOut({ onSignOut, onSignIn }: { onSignOut: () => void; onSignIn: () => void }) {
  const listener = (event: StorageEvent) => {
    if (event.key !== signedOutStore.key) return
    if (!signedOutStore.get()) {
      onSignIn()
      return
    }
    accessToken = null
    onSignOut()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
