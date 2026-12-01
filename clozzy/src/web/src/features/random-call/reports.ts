import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/shared/api/client'
import type { ReportItem } from '@/shared/api/types'

export const reportsKey = ['reports'] as const

/** As fotos são URLs assinadas de 1 h: a lista não fica guardada depois da tela. */
export function reportsQuery() {
  return queryOptions({
    queryKey: reportsKey,
    queryFn: ({ signal }) => apiFetch<ReportItem[]>('/v1/random-call/reports', { signal }),
    staleTime: 0,
    gcTime: 0,
  })
}

export const removeReport = (id: string) => apiFetch<void>(`/v1/random-call/reports/${id}`, { method: 'DELETE' })
