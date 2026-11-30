import { useId, type ReactNode } from 'react'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { LoadingStatus } from '@/shared/ui/LoadingStatus'
import { Notice } from '@/shared/ui/Notice'
import { Screen } from '@/shared/ui/Screen'
import { TextField } from '@/shared/ui/TextField'
import { TopBar } from '@/shared/ui/TopBar'
import { AccountConfirm, type ConfirmState } from './AccountConfirm'
import { LoadError } from './LoadError'
import { ScanArea } from './ScanArea'

/** `idle` = nada aberto · `camera` = lendo o QR · `code` = campo de código. */
export type ScanMode = 'idle' | 'camera' | 'code'

type Props = {
  mode: ScanMode
  onUseCamera: () => void
  onTypeCode: () => void
  /** vídeo da câmera, quando aberta */
  video?: ReactNode
  /** câmera negada ou ausente: fica no campo de código */
  cameraUnavailable?: boolean
  code: string
  onCodeChange: (code: string) => void
  onSubmit: () => void
  busy?: boolean
  errorCode?: string
  confirm?: ConfirmState
}

/** F07: entrar com crachá, pela câmera ou digitando o código. */
export function BadgeSignInView(props: Props) {
  const { mode, busy, errorCode, confirm } = props
  const errorId = useId()
  const typing = mode === 'code'
  return (
    <>
      <Screen
        header={<TopBar title="Entrar com crachá" backTo="/" />}
        dock={
          typing ? (
            <>
              <Button loading={busy} disabled={!props.code.trim()} onPress={props.onSubmit}>
                Entrar
              </Button>
              {props.cameraUnavailable ? null : (
                <Button variant="ghost" icon="camera" disabled={busy} onPress={props.onUseCamera}>
                  Usar câmera
                </Button>
              )}
            </>
          ) : (
            <>
              <Button icon="camera" disabled={busy || mode === 'camera'} onPress={props.onUseCamera}>
                Usar câmera
              </Button>
              <Button variant="ghost" disabled={busy} onPress={props.onTypeCode}>
                Digitar código
              </Button>
            </>
          )
        }
      >
        {typing ? (
          <>
            {props.cameraUnavailable ? <Notice>Sem acesso à câmera. Digite o código do cartão.</Notice> : null}
            <TextField
              label="Código do cartão"
              value={props.code}
              onValueChange={props.onCodeChange}
              describedBy={errorCode ? errorId : undefined}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              maxLength={64}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={busy}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && props.code.trim() && !busy) props.onSubmit()
              }}
            />
          </>
        ) : (
          <ScanArea label="aponte para o QR do crachá">{props.video}</ScanArea>
        )}
        {busy ? <LoadingStatus label="Entrando…" /> : null}
        {errorCode ? (
          <div id={errorId}>
            <LoadError code={errorCode} />
          </div>
        ) : null}
        <Hint align="center">a sessão fica vinculada ao uuid desta conta</Hint>
      </Screen>
      {confirm ? <AccountConfirm {...confirm} /> : null}
    </>
  )
}
