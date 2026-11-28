import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { SessionScreen } from '@/features/account/SessionScreen'
import { ApiError } from '@/shared/api/http'
import { ensureSession, watchSignOut } from '@/shared/auth/session'
import { sessionGateKey, sessionKey } from './queryClient'
import styles from './AppShell.module.css'

/** Gate de sessão: nenhuma rota autenticada monta antes de existir sessão. */
export function SessionBootstrap({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const gate = useQuery({ queryKey: sessionGateKey, queryFn: () => null as 'deactivated' | null, initialData: null, staleTime: Infinity })
  const session = useQuery({ queryKey: sessionKey, queryFn: ensureSession, staleTime: Infinity, gcTime: Infinity })

  useEffect(() => watchSignOut(() => void queryClient.resetQueries()), [queryClient])

  if (session.isPending) {
    return (
      <main className={styles.shell}>
        <p role="status">Entrando…</p>
      </main>
    )
  }

  if (gate.data === 'deactivated' || (session.isError && session.error instanceof ApiError && session.error.code === 'account_deactivated')) {
    return (
      <main className={styles.shell}>
        <SessionScreen gate="deactivated" />
      </main>
    )
  }

  if (session.isError) {
    const code = session.error instanceof ApiError ? session.error.code : 'network_error'
    return (
      <main className={styles.shell}>
        <SessionScreen gate="error" errorCode={code} onRetry={() => void session.refetch()} />
      </main>
    )
  }

  if (session.data === null) {
    return (
      <main className={styles.shell}>
        <SessionScreen gate="signedOut" />
      </main>
    )
  }

  return children
}
