import { ensureSession } from '@/shared/auth/session'
import { signedOutStore, tokenStore } from '@/shared/auth/stores'
import { ApiError, request } from './http'

/** Requisição com Bearer. Em `401` renova a sessão (se não saiu) e repete uma vez. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const usedToken = tokenStore.get()
  const send = () => {
    const headers = new Headers(init.headers)
    const token = tokenStore.get()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return request<T>(path, { ...init, headers })
  }

  try {
    return await send()
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || signedOutStore.get()) throw error
    // outra requisição pode já ter renovado o token
    if (tokenStore.get() === usedToken && !(await ensureSession())) throw error
    return send()
  }
}
