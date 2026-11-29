import { ensureSession } from '@/shared/auth/session'
import { signedOutStore } from '@/shared/auth/stores'
import { ApiError, request } from './http'

/** Rota com sessão. Em 401 abre a sessão de novo e repete uma vez. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await request<T>(path, init)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || signedOutStore.get()) throw error
    if (!(await ensureSession())) throw error
    return request<T>(path, init)
  }
}
