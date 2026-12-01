import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { sessionGateKey, sessionKey } from '@/app/queryClient'
import { ApiError } from '@/shared/api/http'
import type { SessionResponse } from '@/shared/api/types'
import { endLocalSession, ensureSession, signIn } from '@/shared/auth/session'
import { Button } from '@/shared/ui/Button'
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { Notice } from '@/shared/ui/Notice'
import { Text } from '@/features/account/legacy/Text'
import { UuidLabel } from '@/features/account/legacy/UuidLabel'
import { confirmCopy, errorMessages } from './messages'
import styles from './account.module.css'

export type SessionGate = 'signedOut' | 'deactivated' | 'error'

type Props = {
  gate?: SessionGate
  errorCode?: string
  onRetry?: () => void
}

export function SessionScreen({ gate, errorCode, onRetry }: Props) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const session = useQuery({ queryKey: sessionKey, queryFn: ensureSession, staleTime: Infinity })
  const [busy, setBusy] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(gate === 'deactivated')
  const [sheetError, setSheetError] = useState<string | undefined>()
  const [enterError, setEnterError] = useState<string | undefined>(errorCode)

  const applySession = (response: SessionResponse) => {
    queryClient.setQueryData(sessionGateKey, null)
    queryClient.setQueryData(sessionKey, response)
  }

  const enter = async (reactivate: boolean) => {
    setBusy(true)
    setEnterError(undefined)
    setSheetError(undefined)
    try {
      const response = await signIn({ reactivate })
      applySession(response)
    } catch (error) {
      endLocalSession()
      if (error instanceof ApiError && error.code === 'account_deactivated') {
        queryClient.setQueryData(sessionGateKey, 'deactivated')
        setSheetOpen(true)
        return
      }
      const code = error instanceof ApiError ? error.code : 'network_error'
      if (reactivate) setSheetError(code)
      else setEnterError(code)
    } finally {
      setBusy(false)
    }
  }

  if (gate === 'error') {
    return (
      <div className={styles.stack}>
        <Notice tone="error" action={onRetry ? { label: 'tentar de novo', onPress: onRetry } : undefined}>
          {errorMessages[enterError ?? 'network_error'] ?? errorMessages.network_error}
        </Notice>
      </div>
    )
  }

  if (gate === 'signedOut' || gate === 'deactivated') {
    return (
      <div className={styles.stack}>
        <Text weight="strong">Você saiu deste aparelho.</Text>
        <Text tone="muted">Toque em entrar para voltar à sua conta.</Text>
        {enterError ? <Notice tone="error">{errorMessages[enterError] ?? errorMessages.network_error}</Notice> : null}
        <Button loading={busy && !sheetOpen} onPress={() => void enter(false)}>
          entrar
        </Button>
        <ConfirmSheet
          open={sheetOpen || gate === 'deactivated'}
          onOpenChange={(open) => {
            if (busy) return
            setSheetOpen(open)
            if (!open) {
              endLocalSession()
              queryClient.setQueryData(sessionGateKey, null)
              queryClient.setQueryData(sessionKey, null)
            }
          }}
          title={confirmCopy.reactivate.title}
          body={confirmCopy.reactivate.body}
          confirmLabel={confirmCopy.reactivate.confirmLabel}
          busy={busy}
          errorCode={sheetError}
          onConfirm={() => void enter(true)}
        />
      </div>
    )
  }

  const accountId = session.data?.account.id

  return (
    <div className={styles.stack}>
      <Text weight="strong">conta ativa</Text>
      <Text tone="muted">criada pelo UUID do aparelho</Text>
      {accountId ? <UuidLabel value={accountId} /> : null}
      <Button variant="ghost" onPress={() => navigate('/conta')}>
        ver minha conta
      </Button>
    </div>
  )
}
