import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { EntryView } from '@/features/account/ui/EntryView'
import { ApiError, codeOf } from '@/shared/api/http'
import { endLocalSession, ensureSession, signIn, watchSignOut } from '@/shared/auth/session'
import styles from './AppShell.module.css'
import { sessionGateKey, sessionKey } from './queryClient'

/** Gate: nenhuma rota da conta monta antes da sessão. F01 fica em `/`. */
export function SessionBootstrap() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const gate = useQuery({
    queryKey: sessionGateKey,
    queryFn: () => null as 'deactivated' | null,
    initialData: null,
    staleTime: Infinity,
  })
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: () => (window.location.pathname === '/entrar/cracha' ? Promise.resolve(null) : ensureSession()),
    staleTime: Infinity,
    retry: false,
  })
  const [hold, setHold] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorCode, setErrorCode] = useState<string | undefined>()

  useEffect(
    () =>
      watchSignOut(() => {
        queryClient.setQueryData(sessionKey, null)
        queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' })
      }),
    [queryClient],
  )

  const created = session.data?.created === true
  useEffect(() => {
    if (!created) return
    const timer = window.setTimeout(() => setHold(false), 1800)
    return () => window.clearTimeout(timer)
  }, [created])

  async function enter(reactivate: boolean) {
    setBusy(true)
    setErrorCode(undefined)
    try {
      const next = await signIn({ reactivate })
      queryClient.setQueryData(sessionGateKey, null)
      queryClient.setQueryData(sessionKey, next)
      setHold(Boolean(next.created))
      void navigate('/')
    } catch (error) {
      if (error instanceof ApiError && error.code === 'account_deactivated') {
        queryClient.setQueryData(sessionGateKey, 'deactivated')
        return
      }
      if (reactivate) endLocalSession()
      setErrorCode(codeOf(error))
    } finally {
      setBusy(false)
    }
  }

  if (location.pathname === '/entrar/cracha') {
    if (session.data) return <Navigate to="/" replace />
    return (
      <div className={styles.frame}>
        <Outlet />
      </div>
    )
  }

  const deactivated =
    gate.data === 'deactivated' || (session.isError && session.error instanceof ApiError && session.error.code === 'account_deactivated')

  if (session.isPending || (created && hold)) {
    return (
      <div className={styles.frame}>
        <EntryView state="opening" onSkip={() => setHold(false)} errorCode={errorCode} onRetry={() => void session.refetch()} />
      </div>
    )
  }

  if (!session.data) {
    return (
      <div className={styles.frame}>
        <EntryView
          state="signedOut"
          busy={busy}
          errorCode={deactivated ? undefined : (errorCode ?? (session.isError ? codeOf(session.error) : undefined))}
          onEnter={() => void enter(false)}
          onBadge={() => void navigate('/entrar/cracha')}
          confirm={
            deactivated
              ? {
                  action: 'reactivate',
                  busy,
                  onConfirm: () => void enter(true),
                  onCancel: () => {
                    endLocalSession()
                    setErrorCode(undefined)
                    queryClient.setQueryData(sessionGateKey, null)
                    queryClient.setQueryData(sessionKey, null)
                  },
                }
              : undefined
          }
        />
      </div>
    )
  }

  return <Outlet />
}
