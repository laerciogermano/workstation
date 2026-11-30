import { useEffect, useEffectEvent } from 'react'
import { BrandSymbol } from '@/shared/ui/Brand'
import { Button } from '@/shared/ui/Button'
import { Lede } from '@/shared/ui/Lede'
import { LoadingStatus } from '@/shared/ui/LoadingStatus'
import { Screen } from '@/shared/ui/Screen'
import { AccountConfirm, type ConfirmState } from './AccountConfirm'
import styles from './EntryView.module.css'
import { LoadError } from './LoadError'

type Props =
  | {
      state: 'opening'
      /** um toque (ou Enter) adianta a ida para a tela inicial */
      onSkip?: () => void
      errorCode?: string
      onRetry?: () => void
    }
  | {
      state: 'signedOut'
      onEnter: () => void
      onBadge: () => void
      busy?: boolean
      errorCode?: string
      confirm?: ConfirmState
    }

type Opening = Extract<Props, { state: 'opening' }>

const SKIP_KEYS = ['Enter', ' ', 'Escape']

/** Sem botão na tela (D16): o toque é na área toda e o teclado vale na janela. */
function OpeningView({ onSkip, errorCode, onRetry }: Opening) {
  const skipByKey = useEffectEvent((event: KeyboardEvent) => {
    // não rouba o Enter do botão de tentar de novo
    if (event.target instanceof HTMLButtonElement || !SKIP_KEYS.includes(event.key)) return
    onSkip?.()
  })
  useEffect(() => {
    window.addEventListener('keydown', skipByKey)
    return () => window.removeEventListener('keydown', skipByKey)
  }, [])

  return (
    <div className={styles.touch} onClick={onSkip}>
      <Screen center>
        <BrandSymbol />
        <Lede title="Você já está dentro." align="center">
          Sua conta nasce neste aparelho, sem cadastro.
        </Lede>
        {errorCode ? (
          <LoadError code={errorCode} onRetry={onRetry} />
        ) : (
          <LoadingStatus label="Abrindo o Clozzy…" />
        )}
      </Screen>
    </div>
  )
}

/** F01: entrada silenciosa; o estado “saiu” usa o mesmo visual, com as duas portas. */
export function EntryView(props: Props) {
  if (props.state === 'opening') return <OpeningView {...props} />
  return (
    <>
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
        {props.errorCode ? <LoadError code={props.errorCode} /> : null}
      </Screen>
      {props.confirm ? <AccountConfirm {...props.confirm} /> : null}
    </>
  )
}
