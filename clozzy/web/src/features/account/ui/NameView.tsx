import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { Screen } from '@/shared/ui/Screen'
import { TextField } from '@/shared/ui/TextField'
import { TopBar } from '@/shared/ui/TopBar'
import { LoadError } from './LoadError'

type Props = {
  value: string
  onValueChange: (value: string) => void
  onSave: () => void
  saving?: boolean
  errorCode?: string
}

/** F04: alterar nome. */
export function NameView({ value, onValueChange, onSave, saving, errorCode }: Props) {
  return (
    <Screen
      header={<TopBar title="Alterar nome" backTo="/conta" />}
      dock={
        <Button loading={saving} onPress={onSave}>
          Salvar nome
        </Button>
      }
    >
      <TextField
        label="Nome"
        value={value}
        onValueChange={onValueChange}
        placeholder="Sem nome"
        maxLength={30}
        disabled={saving}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSave()
        }}
      />
      <Hint>É o nome que aparece para quem você puxa assunto. Sem um nome, fica “Sem nome”.</Hint>
      {errorCode ? <LoadError code={errorCode} /> : null}
    </Screen>
  )
}
