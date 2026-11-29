import { Button } from '@/shared/ui/Button'
import { Lede } from '@/shared/ui/Lede'
import { Screen } from '@/shared/ui/Screen'
import { TopBar } from '@/shared/ui/TopBar'
import { AccountConfirm, type ConfirmState } from './AccountConfirm'
import { LoadError } from './LoadError'

type Props = {
  /** sai direto, sem confirmação */
  onSignOut: () => void
  onDeactivate: () => void
  onRemove: () => void
  signingOut?: boolean
  errorCode?: string
  /** desativar e excluir pedem confirmação */
  confirm: ConfirmState
}

/** F08: sair, desativar ou excluir. */
export function SignOutView({ onSignOut, onDeactivate, onRemove, signingOut, errorCode, confirm }: Props) {
  return (
    <>
      <Screen
        header={<TopBar title="Sair" backTo="/conta" />}
        dock={
          <>
            <Button loading={signingOut} onPress={onSignOut}>
              Sair deste aparelho
            </Button>
            <Button variant="ghost" disabled={signingOut} onPress={onDeactivate}>
              Desativar conta
            </Button>
            <Button variant="text" disabled={signingOut} onPress={onRemove}>
              Excluir conta
            </Button>
          </>
        }
      >
        <Lede title="Vai sair deste aparelho?">Ao tocar em entrar, você volta para esta mesma conta.</Lede>
        {errorCode ? <LoadError code={errorCode} /> : null}
      </Screen>
      <AccountConfirm {...confirm} />
    </>
  )
}
