import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/shared/api/client'
import type { Account, BadgeResponse } from '@/shared/api/types'
import { badgeKey, meKey } from './keys'

export function meQuery() {
  return queryOptions({
    queryKey: meKey,
    queryFn: ({ signal }) => apiFetch<Account>('/v1/me', { signal }),
    staleTime: 30 * 60 * 1000,
  })
}

export function badgeQuery() {
  return queryOptions({
    queryKey: badgeKey,
    queryFn: ({ signal }) => apiFetch<BadgeResponse>('/v1/me/badge', { signal }),
    staleTime: 0,
    gcTime: 0,
  })
}
