import { useQueryClient } from '@tanstack/react-query'
import { meKey } from './keys'

const retried = new Set<string>()

/** A URL da foto vence em 1 h: busque a conta de novo, uma vez por URL (D15). */
export function useAvatarRefresh(url: string | undefined) {
  const queryClient = useQueryClient()
  return () => {
    if (!url || retried.has(url)) return
    retried.add(url)
    void queryClient.invalidateQueries({ queryKey: meKey })
  }
}
