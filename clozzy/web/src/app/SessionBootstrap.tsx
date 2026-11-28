import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { ApiError } from '@/shared/api/http'
import { ensureSession, signIn, watchSignOut } from '@/shared/auth/session'
import { Button } from '@/shared/ui/Button'
import styles from './AppShell.module.css'

const sessionKey = ['session'] as const

const errorMessages: Record<string, string> = {
  account_deactivated: 'Sua conta está desativada.',
  rate_limited: 'Muitas tentativas. Espere um instante.',
}

/** Gate de sessão: nenhuma rota autenticada monta antes de existir sessão. */
export function SessionBootstrap({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const session = useQuery({ queryKey: sessionKey, queryFn: ensureSession, staleTime: Infinity, gcTime: Infinity })

  // saiu em outra aba: reabre o gate aqui também
  useEffect(() => watchSignOut(() => void queryClient.resetQueries()), [queryClient])

  if (session.isPending) {
    return (
      <main className={styles.shell}>
        <p role="status">Entrando…</p>
      </main>
    )
  }

  if (session.isError) {
    const code = session.error instanceof ApiError ? session.error.code : 'network_error'
    return (
      <main className={styles.shell}>
        <p role="alert">{errorMessages[code] ?? 'Não deu para entrar.'}</p>
        <Button loading={session.isFetching} onPress={() => void session.refetch()}>
          tentar de novo
        </Button>
      </main>
    )
  }

  if (session.data === null) {
    return (
      <main className={styles.shell}>
        <p>Você saiu deste aparelho.</p>
        <Button
          onPress={() => {
            signIn()
            void queryClient.resetQueries({ queryKey: sessionKey })
          }}
        >
          entrar
        </Button>
      </main>
    )
  }

  return children
}
