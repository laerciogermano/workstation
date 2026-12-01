import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/shared/api/client'
import type { Account } from '@/shared/api/types'
import { endLocalSession } from '@/shared/auth/session'
import { meKey, sessionKey } from './keys'

function clearDevice(queryClient: QueryClient) {
  endLocalSession()
  queryClient.setQueryData(sessionKey, null)
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' })
}

export function useUpdateName() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (displayName: string) => {
      const name = displayName.trim()
      return apiFetch<Account>('/v1/me', {
        method: 'PATCH',
        body: JSON.stringify({ meta: {}, body: { displayName: name === '' ? null : name } }),
      })
    },
    onSuccess: (account) => queryClient.setQueryData(meKey, account),
  })
}

export function useUploadAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData()
      body.append('meta', '{}')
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

export function useAccountActions() {
  const queryClient = useQueryClient()
  const finish = {
    onSuccess: () => clearDevice(queryClient),
  }
  return {
    signOut: useMutation({
      mutationFn: () => apiFetch<void>('/v1/sessions/current', { method: 'DELETE' }),
      ...finish,
    }),
    deactivate: useMutation({
      mutationFn: () => apiFetch<void>('/v1/me/deactivate', { method: 'POST' }),
      ...finish,
    }),
    remove: useMutation({
      mutationFn: () => apiFetch<void>('/v1/me', { method: 'DELETE' }),
      ...finish,
    }),
  }
}
