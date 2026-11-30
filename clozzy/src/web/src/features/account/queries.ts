import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/shared/api/client'
import type { Account, Badge } from '@/shared/api/types'
import { ensureSession } from '@/shared/auth/session'
import { renderBadge } from './badge'
import { badgeKey, meKey, sessionGateKey, sessionKey } from './keys'
import { buildQr } from './qr'

/** menor que a validade de 1 h da URL da foto */
const ME_STALE_MS = 30 * 60 * 1000

export function sessionQuery() {
  return queryOptions({ queryKey: sessionKey, queryFn: ensureSession, staleTime: Infinity, retry: false })
}

export type SessionGate = 'deactivated' | null

/** Estado local: a API recusou a sessão porque a conta está desativada. */
export function sessionGateQuery() {
  return queryOptions({
    queryKey: sessionGateKey,
    queryFn: (): SessionGate => null,
    initialData: null as SessionGate,
    staleTime: Infinity,
  })
}

export function meQuery() {
  return queryOptions({
    queryKey: meKey,
    queryFn: ({ signal }) => apiFetch<Account>('/v1/me', { signal }),
    staleTime: ME_STALE_MS,
  })
}

/** Código do crachá e a matriz do QR. Não fica em cache depois da tela. */
export function badgeQuery() {
  return queryOptions({
    queryKey: badgeKey,
    queryFn: async ({ signal }) => {
      const { code } = await apiFetch<Badge>('/v1/me/badge', { signal })
      return { code, qr: await buildQr(code) }
    },
    staleTime: 0,
    gcTime: 0,
  })
}

/** PNG do cartão: nasce ao abrir F06; o toque só baixa (D14). */
export function badgeCardQuery(account: Account | undefined, code: string | undefined) {
  return queryOptions({
    queryKey: [...badgeKey, 'png', account?.id, account?.handle, account?.avatar?.url],
    queryFn: () => {
      if (!account || !code) throw new Error('badge_not_ready')
      return renderBadge(account, code)
    },
    enabled: Boolean(account && code),
    staleTime: Infinity,
    gcTime: 0,
  })
}
