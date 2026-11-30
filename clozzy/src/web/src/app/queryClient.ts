import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { sessionGateKey, sessionKey } from '@/features/account/keys'
import { ApiError } from '@/shared/api/http'

const MAX_RETRIES = 2

const isClientError = (error: unknown) => error instanceof ApiError && error.status < 500

export function createQueryClient() {
  /** 403 no meio da sessão volta para a entrada com reativar (D11). */
  function onAccountDeactivated(error: unknown) {
    if (!(error instanceof ApiError) || error.code !== 'account_deactivated') return
    queryClient.setQueryData(sessionGateKey, 'deactivated')
    queryClient.setQueryData(sessionKey, null)
  }

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (error) => onAccountDeactivated(error) }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (!mutation.meta?.handlesDeactivated) onAccountDeactivated(error)
      },
    }),
    defaultOptions: {
      queries: { retry: (count, error) => !isClientError(error) && count < MAX_RETRIES },
    },
  })
  return queryClient
}
