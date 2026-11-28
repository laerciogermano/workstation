import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { meKey, sessionKey } from '@/app/queryClient'
import { apiFetch } from '@/shared/api/client'
import type { Account } from '@/shared/api/types'
import { endLocalSession } from '@/shared/auth/session'

export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: () => apiFetch<Account>('/v1/me'),
  })
}

export function useUploadAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData()
      body.append('file', file)
      return apiFetch<Account>('/v1/me/avatar', { method: 'POST', body })
    },
    onSuccess: (account) => {
      queryClient.setQueryData(meKey, account)
    },
  })
}

export function useRemoveAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<Account>('/v1/me/avatar', { method: 'DELETE' }),
    onSuccess: (account) => {
      queryClient.setQueryData(meKey, account)
    },
  })
}

/** D12: após 204 limpa aparelho, navega /conta e zera o cache. */
function afterLifecycle(queryClient: ReturnType<typeof useQueryClient>, navigate: ReturnType<typeof useNavigate>, forgetDevice: boolean) {
  endLocalSession({ forgetDevice })
  navigate('/conta', { replace: true })
  queryClient.setQueryData(sessionKey, null)
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' })
}

export function useAccountActions() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const signOut = useMutation({
    mutationFn: () => apiFetch<void>('/v1/sessions/current', { method: 'DELETE' }),
    onSuccess: () => afterLifecycle(queryClient, navigate, false),
  })

  const deactivate = useMutation({
    mutationFn: () => apiFetch<void>('/v1/me/deactivate', { method: 'POST' }),
    onSuccess: () => afterLifecycle(queryClient, navigate, false),
  })

  const remove = useMutation({
    mutationFn: () => apiFetch<void>('/v1/me', { method: 'DELETE' }),
    onSuccess: () => afterLifecycle(queryClient, navigate, true),
  })

  return { signOut, deactivate, remove }
}
