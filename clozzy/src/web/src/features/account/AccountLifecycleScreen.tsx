import { useState } from 'react'
import { codeOf } from '@/shared/api/http'
import { useAccountActions } from './mutations'
import { SignOutView } from './ui/SignOutView'
import { useScreenTitle } from './useScreenTitle'

type Pending = 'deactivate' | 'remove'

/** F08: sair age na hora. Desativar e excluir pedem confirmação. */
export function AccountLifecycleScreen() {
  const actions = useAccountActions()
  const [action, setAction] = useState<Pending | null>(null)
  useScreenTitle('Sair')
  const confirmed = action ? actions[action] : undefined

  return (
    <SignOutView
      signingOut={actions.signOut.isPending}
      errorCode={actions.signOut.error ? codeOf(actions.signOut.error) : undefined}
      onSignOut={() => actions.signOut.mutate()}
      onDeactivate={() => setAction('deactivate')}
      onRemove={() => setAction('remove')}
      confirm={{
        action,
        busy: confirmed?.isPending,
        errorCode: confirmed?.error ? codeOf(confirmed.error) : undefined,
        onConfirm: () => confirmed?.mutate(),
        onCancel: () => {
          confirmed?.reset()
          setAction(null)
        },
      }}
    />
  )
}
