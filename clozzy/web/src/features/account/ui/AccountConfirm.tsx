import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { confirmCopy, errorMessages } from '../messages'

export type ConfirmAction = 'deactivate' | 'remove' | 'reactivate'

export type ConfirmState = {
  /** `null` = fechada */
  action: ConfirmAction | null
  onConfirm: () => void
  onCancel: () => void
  busy?: boolean
  errorCode?: string
}

/** Confirmação de desativar, excluir e reativar, com os textos de cada ação. */
export function AccountConfirm({ action, onConfirm, onCancel, busy, errorCode }: ConfirmState) {
  if (!action) return null
  const copy = confirmCopy[action]
  return (
    <ConfirmSheet
      open
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
      title={copy.title}
      body={copy.body}
      confirmLabel={copy.confirmLabel}
      onConfirm={onConfirm}
      busy={busy}
      errorCode={errorCode ? (errorMessages[errorCode] ?? errorMessages.network_error) : undefined}
    />
  )
}
