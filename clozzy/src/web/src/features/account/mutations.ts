import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/shared/api/client'
import type { Account } from '@/shared/api/types'
import { endLocalSession, forgetDevice, signInWithBadge } from '@/shared/auth/session'
import { showToast } from '@/shared/ui/toastStore'
import { meKey, sessionGateKey, sessionKey } from './keys'
import { toastMessages } from './messages'

/** Tira da memória tudo o que é da conta (D12). */
export function clearAccountCache(queryClient: QueryClient) {
  queryClient.setQueryData(sessionKey, null)
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] })
}

export function useUpdateName() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      apiFetch<Account>('/v1/me', { method: 'PATCH', body: JSON.stringify({ displayName: name.trim() || null }) }),
    onSuccess: (account) => queryClient.setQueryData(meKey, account),
  })
}

export function useUploadAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData()
      body.append('file', file)
      return apiFetch<Account>('/v1/me/avatar', { method: 'POST', body })
    },
    onSuccess: (account) => queryClient.setQueryData(meKey, account),
  })
}

export function useRemoveAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<Account>('/v1/me/avatar', { method: 'DELETE' }),
    onSuccess: (account) => queryClient.setQueryData(meKey, account),
  })
}

export function useBadgeSignIn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: signInWithBadge,
    // a conta desativada é a do crachá: a própria tela pergunta
    meta: { handlesDeactivated: true },
    onSuccess: (session) => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] })
      queryClient.setQueryData(sessionGateKey, null)
      queryClient.setQueryData(sessionKey, session)
    },
  })
}

type Exit = { path: string; method: 'POST' | 'DELETE'; message: string; forgetsDevice?: boolean }

/**
 * F08. Sem atualização otimista: só depois do 204.
 * O aviso sai aqui porque a tela desmonta junto com a sessão.
 */
function useExit({ path, method, message, forgetsDevice }: Exit) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<void>(path, { method }),
    onSuccess: () => {
      if (forgetsDevice) forgetDevice()
      endLocalSession()
      clearAccountCache(queryClient)
      showToast(message)
    },
  })
}

export function useAccountActions() {
  return {
    signOut: useExit({ path: '/v1/sessions/current', method: 'DELETE', message: toastMessages.signedOut }),
    deactivate: useExit({ path: '/v1/me/deactivate', method: 'POST', message: toastMessages.deactivated }),
    remove: useExit({ path: '/v1/me', method: 'DELETE', message: toastMessages.deletionRequested, forgetsDevice: true }),
  }
}
