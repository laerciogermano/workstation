import { BrandSymbol } from '@/shared/ui/Brand'
import { Button } from '@/shared/ui/Button'
import { Lede } from '@/shared/ui/Lede'
import { LoadingStatus } from '@/shared/ui/LoadingStatus'
import { Screen } from '@/shared/ui/Screen'
import { AccountConfirm, type ConfirmState } from './AccountConfirm'
import { LoadError } from './LoadError'

type Props =
  | {
      state: 'opening'
      /** toque adianta a ida para o Random Call (conta nova) */
      onSkip?: () => void
      errorCode?: string
      onRetry?: () => void
      confirm?: ConfirmState
    }
  | {
      state: 'signedOut'
      onEnter: () => void
      onBadge: () => void
      busy?: boolean
      errorCode?: string
      confirm?: ConfirmState
    }

/** F01: entrada silenciosa; o estado "saiu" usa o mesmo visual, com as duas portas. */
export function EntryView(props: Props) {
  const { errorCode, confirm } = props
  return (
    <>
      {props.state === 'opening' ? (
        <Screen center>
          <div onClick={props.onSkip}>
            <BrandSymbol />
          </div>
          <Lede title="Você já está dentro." align="center">
            Sua conta nasce neste aparelho, sem cadastro.
          </Lede>
          {errorCode ? (
            <LoadError code={errorCode} onRetry={props.onRetry} />
          ) : (
            <LoadingStatus label="Abrindo o Random Call…" />
          )}
        </Screen>
      ) : (
        <Screen
          center
          dock={
            <>
              <Button loading={props.busy} onPress={props.onEnter}>
                Entrar
              </Button>
              <Button variant="ghost" disabled={props.busy} onPress={props.onBadge}>
                Entrar com crachá
              </Button>
            </>
          }
        >
          <BrandSymbol />
          <Lede title="Você saiu deste aparelho." align="center">
            Toque em entrar para voltar à sua conta.
          </Lede>
          {errorCode ? <LoadError code={errorCode} /> : null}
        </Screen>
      )}
      {confirm ? <AccountConfirm {...confirm} /> : null}
    </>
  )
}
