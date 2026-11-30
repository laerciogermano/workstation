import { useId } from 'react'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { Screen } from '@/shared/ui/Screen'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TextField } from '@/shared/ui/TextField'
import { TopBar } from '@/shared/ui/TopBar'
import { LoadError } from './LoadError'

type Props = {
  value: string
  onValueChange: (value: string) => void
  onSave: () => void
  saving?: boolean
  loading?: boolean
  loadError?: string
  onRetry?: () => void
  /** erro ao salvar */
  errorCode?: string
}

/** F04: alterar nome. */
export function NameView({ value, onValueChange, onSave, saving, loading, loadError, onRetry, errorCode }: Props) {
  const noteId = useId()
  const ready = !loading && !loadError
  return (
    <Screen
      header={<TopBar title="Alterar nome" backTo="/conta" />}
      dock={
        ready ? (
          <Button loading={saving} onPress={onSave}>
            Salvar nome
          </Button>
        ) : null
      }
    >
      {loading ? <Skeleton variant="row" /> : null}
      {loadError ? <LoadError code={loadError} onRetry={onRetry} /> : null}
      {ready ? (
        <>
          <TextField
            label="Nome"
            value={value}
            onValueChange={onValueChange}
            describedBy={noteId}
            placeholder="Sem nome"
            maxLength={30}
            autoComplete="off"
            disabled={saving}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onSave()
            }}
          />
          <div id={noteId}>
            <Hint>É o nome que aparece para quem você puxa assunto. Sem um nome, fica “Sem nome”.</Hint>
            {errorCode ? <LoadError code={errorCode} /> : null}
          </div>
        </>
      ) : null}
    </Screen>
  )
}
