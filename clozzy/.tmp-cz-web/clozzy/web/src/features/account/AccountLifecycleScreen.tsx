import { useState } from 'react'
import { useNavigate } from 'react-router'
import { codeOf } from '@/shared/api/http'
import { useAccountActions } from './mutations'
import type { ConfirmAction } from './ui/AccountConfirm'
import { SignOutView } from './ui/SignOutView'
import { useScreenTitle } from './useScreenTitle'

/** F08: sair age na hora. Desativar e excluir pedem confirmação. */
export function AccountLifecycleScreen() {
  const navigate = useNavigate()
  const actions = useAccountActions()
  const [action, setAction] = useState<ConfirmAction | null>(null)
  useScreenTitle('Sair')
  const pending = actions.deactivate.isPending || actions.remove.isPending
  const actionError = actions.deactivate.isError ? actions.deactivate.error : actions.remove.isError ? actions.remove.error : undefined

  function run(next: ConfirmAction) {
    const mutation = next === 'deactivate' ? actions.deactivate : actions.remove
    mutation.mutate(undefined, { onSuccess: () => void navigate('/') })
  }

  return (
    <SignOutView
      signingOut={actions.signOut.isPending}
      errorCode={actions.signOut.isError ? codeOf(actions.signOut.error) : undefined}
      onSignOut={() => actions.signOut.mutate(undefined, { onSuccess: () => void navigate('/') })}
      onDeactivate={() => setAction('deactivate')}
      onRemove={() => setAction('remove')}
      confirm={{
        action,
        busy: pending,
        errorCode: actionError ? codeOf(actionError) : undefined,
        onCancel: () => setAction(null),
        onConfirm: () => {
          if (action === 'deactivate' || action === 'remove') run(action)
        },
      }}
    />
  )
}
