import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/http'
import { tokenStore } from '@/shared/auth/stores'

export const sessionKey = ['session'] as const
export const sessionGateKey = ['sessionGate'] as const
export const meKey = ['me'] as const

function isDeactivated(error: unknown) {
  return error instanceof ApiError && error.code === 'account_deactivated'
}

/** D11: 403 no meio da sessão reabre o gate com reativar. */
function onAccountDeactivated(queryClient: QueryClient, error: unknown): void {
  if (!isDeactivated(error)) return
  tokenStore.clear()
  queryClient.setQueryData(sessionGateKey, 'deactivated')
  queryClient.setQueryData(sessionKey, null)
}

export function createQueryClient() {
  const holder: { client?: QueryClient } = {}
  const handle = (error: unknown): void => {
    if (holder.client) onAccountDeactivated(holder.client, error)
  }
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handle }),
    mutationCache: new MutationCache({ onError: handle }),
    defaultOptions: {
      queries: {
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
      },
    },
  })
  holder.client = queryClient
  return queryClient
}
