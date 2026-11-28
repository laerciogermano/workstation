import { useState } from 'react'
import { ApiError } from '@/shared/api/http'
import { Button } from '@/shared/ui/Button'
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { TopBar } from '@/shared/ui/TopBar'
import { useAccountActions } from './api'
import { confirmCopy } from './messages'
import styles from './account.module.css'

type Action = 'signOut' | 'deactivate' | 'remove'

export function AccountLifecycleScreen() {
  const { signOut, deactivate, remove } = useAccountActions()
  const [action, setAction] = useState<Action | null>(null)

  const mutation = action === 'signOut' ? signOut : action === 'deactivate' ? deactivate : remove
  const copy = action ? confirmCopy[action] : null

  return (
    <div className={styles.stack}>
      <TopBar title="sair" backTo="/conta" />
      <div className={styles.actions}>
        <Button onPress={() => setAction('signOut')}>sair deste aparelho</Button>
        <Button variant="ghost" onPress={() => setAction('deactivate')}>
          desativar conta
        </Button>
        <Button variant="text" onPress={() => setAction('remove')}>
          excluir conta
        </Button>
      </div>
      {copy && action ? (
        <ConfirmSheet
          open
          onOpenChange={(open) => {
            if (!open && !mutation.isPending) setAction(null)
          }}
          title={copy.title}
          body={copy.body}
          confirmLabel={copy.confirmLabel}
          busy={mutation.isPending}
          errorCode={mutation.error instanceof ApiError ? mutation.error.code : mutation.isError ? 'network_error' : undefined}
          onConfirm={() => mutation.mutate()}
        />
      ) : null}
    </div>
  )
}
