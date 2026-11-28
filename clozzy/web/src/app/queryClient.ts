import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/http'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // 4xx não melhora repetindo
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
      },
    },
  })
}
