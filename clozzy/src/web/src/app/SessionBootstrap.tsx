import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { sessionGateKey, sessionKey } from '@/features/account/keys'
import { clearAccountCache } from '@/features/account/mutations'
import { sessionGateQuery, sessionQuery } from '@/features/account/queries'
import { AccountLayout } from '@/features/account/ui/AccountLayout'
import { EntryView } from '@/features/account/ui/EntryView'
import { useScreenTitle } from '@/features/account/useScreenTitle'
import { ApiError, codeOf } from '@/shared/api/http'
import { endLocalSession, signIn, watchSignOut } from '@/shared/auth/session'
import { signedOutStore } from '@/shared/auth/stores'
import styles from './AppShell.module.css'

/** quanto tempo a conta nova vê a entrada */
export const NEW_ACCOUNT_HOLD_MS = 1800
const BADGE_PATH = '/entrar/cracha'

const isDeactivated = (error: unknown) => error instanceof ApiError && error.code === 'account_deactivated'

/** Gate: nenhuma rota da conta monta antes da sessão (F01). */
export function SessionBootstrap() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const gate = useQuery(sessionGateQuery())
  const session = useQuery(sessionQuery())
  const [hold, setHold] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorCode, setErrorCode] = useState<string>()

  useEffect(
    () =>
      watchSignOut({
        onSignOut: () => clearAccountCache(queryClient),
        onSignIn: () => void queryClient.invalidateQueries({ queryKey: sessionKey }),
      }),
    [queryClient],
  )

  const isNew = session.data?.created === true
  useEffect(() => {
    if (!isNew) return
    const timer = window.setTimeout(() => setHold(false), NEW_ACCOUNT_HOLD_MS)
    return () => window.clearTimeout(timer)
  }, [isNew])

  const deactivated = gate.data === 'deactivated' || isDeactivated(session.error)
  /** falha ao abrir (rede, limite…) de quem não saiu */
  const failed = session.isError && !deactivated && !signedOutStore.get()
  const opening = session.isPending || failed || (isNew && hold)
  const signedOut = !opening && !session.data
  useScreenTitle(opening ? '' : signedOut && pathname === '/' ? 'Entrar' : null)

  async function enter(reactivate: boolean) {
    setBusy(true)
    setErrorCode(undefined)
    try {
      const next = await signIn({ reactivate })
      setHold(next.created)
      queryClient.setQueryData(sessionGateKey, null)
      queryClient.setQueryData(sessionKey, next)
    } catch (error) {
      if (isDeactivated(error)) {
        queryClient.setQueryData(sessionGateKey, 'deactivated')
        return
      }
      setErrorCode(codeOf(error))
      // reativar falhou: a pessoa segue fora (D10)
      if (reactivate) cancelReactivation()
    } finally {
      setBusy(false)
    }
  }

  function cancelReactivation() {
    endLocalSession()
    queryClient.setQueryData(sessionGateKey, null)
    queryClient.setQueryData(sessionKey, null)
  }

  if (opening) {
    return (
      <div className={styles.frame}>
        <EntryView
          state="opening"
          onSkip={() => setHold(false)}
          errorCode={failed ? codeOf(session.error) : undefined}
          onRetry={() => void session.refetch()}
        />
      </div>
    )
  }

  // F07 é a porta de quem saiu
  if (pathname === BADGE_PATH) {
    if (session.data) return <Navigate to="/" replace />
    return (
      <div className={styles.frame}>
        <AccountLayout>
          <Outlet />
        </AccountLayout>
      </div>
    )
  }

  if (session.data) return <Outlet />
  if (pathname !== '/') return <Navigate to="/" replace />

  return (
    <div className={styles.frame}>
      <AccountLayout>
        <EntryView
          state="signedOut"
          busy={busy}
          errorCode={errorCode}
          onEnter={() => void enter(false)}
          onBadge={() => void navigate(BADGE_PATH)}
          confirm={
            deactivated
              ? { action: 'reactivate', busy, onConfirm: () => void enter(true), onCancel: cancelReactivation }
              : undefined
          }
        />
      </AccountLayout>
    </div>
  )
}
