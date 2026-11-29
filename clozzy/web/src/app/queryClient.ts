import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { sessionGateKey, sessionKey } from '@/features/account/keys'
import { ApiError } from '@/shared/api/http'

export { meKey, sessionGateKey, sessionKey } from '@/features/account/keys'

/** 403 no meio da sessão volta para a entrada com reativar. */
function onAccountDeactivated(queryClient: QueryClient, error: unknown): void {
  if (!(error instanceof ApiError) || error.code !== 'account_deactivated') return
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
