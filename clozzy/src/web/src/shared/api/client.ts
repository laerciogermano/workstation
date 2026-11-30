import { getAccessToken, renewSession } from '@/shared/auth/session'
import { signedOutStore } from '@/shared/auth/stores'
import { ApiError, request } from './http'

/** Rota com sessão. Em 401 abre a sessão de novo e repete a chamada uma vez. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const accessToken = getAccessToken()
  try {
    return await request<T>(path, { ...init, accessToken })
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || signedOutStore.get()) throw error
    if (!(await renewSession(accessToken))) throw error
    return request<T>(path, { ...init, accessToken: getAccessToken() })
  }
}
