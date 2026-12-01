import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { Notice } from '@/shared/ui/Notice'
import { Screen } from '@/shared/ui/Screen'
import { TextField } from '@/shared/ui/TextField'
import { TopBar } from '@/shared/ui/TopBar'
import { AccountConfirm, type ConfirmState } from './AccountConfirm'
import { LoadError } from './LoadError'
import { ScanArea } from './ScanArea'

type Props = {
  mode: 'camera' | 'code'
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
              <Button icon="camera" loading={busy} onPress={props.onUseCamera}>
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
              placeholder="XXXX-XXXX-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={busy}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && props.code.trim()) props.onSubmit()
              }}
            />
          </>
        ) : (
          <ScanArea label="aponte para o QR do crachá">{props.video}</ScanArea>
        )}
        {errorCode ? <LoadError code={errorCode} /> : null}
        <Hint align="center">a sessão fica vinculada ao uuid desta conta</Hint>
      </Screen>
      {confirm ? <AccountConfirm {...confirm} /> : null}
    </>
  )
}
