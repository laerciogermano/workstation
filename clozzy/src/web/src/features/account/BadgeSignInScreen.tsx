import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, codeOf } from '@/shared/api/http'
import { useBadgeSignIn } from './mutations'
import { BadgeSignInView, type ScanMode } from './ui/BadgeSignInView'
import { useQrScanner } from './useQrScanner'
import { useScreenTitle } from './useScreenTitle'

const isDeactivated = (error: unknown) => error instanceof ApiError && error.code === 'account_deactivated'

/** F07: câmera ou código. Sem câmera, abre o campo. */
export function BadgeSignInScreen() {
  const navigate = useNavigate()
  const enter = useBadgeSignIn()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [mode, setMode] = useState<ScanMode>('idle')
  const [code, setCode] = useState('')
  const [cameraUnavailable, setCameraUnavailable] = useState(false)
  /** código à espera da resposta sobre reativar */
  const [toReactivate, setToReactivate] = useState<string | null>(null)
  useScreenTitle('Entrar com crachá')

  function submit(value: string, reactivate = false) {
    enter.mutate(
      { code: value.trim(), reactivate },
      {
        onSuccess: () => void navigate('/'),
        onError: (error) => {
          if (isDeactivated(error)) setToReactivate(value)
        },
      },
    )
  }

  function changeMode(next: ScanMode) {
    enter.reset()
    setMode(next)
  }

  useQrScanner({
    active: mode === 'camera',
    videoRef,
    onCode: (value) => {
      setMode('idle')
      submit(value)
    },
    onUnavailable: () => {
      setCameraUnavailable(true)
      setMode('code')
    },
  })

  const errorCode = enter.error ? codeOf(enter.error) : undefined

  return (
    <BadgeSignInView
      mode={mode}
      onUseCamera={() => changeMode('camera')}
      onTypeCode={() => changeMode('code')}
      cameraUnavailable={cameraUnavailable}
      video={mode === 'camera' ? <video ref={videoRef} muted playsInline aria-label="câmera do crachá" /> : undefined}
      code={code}
      onCodeChange={(next) => {
        enter.reset()
        setCode(next)
      }}
      onSubmit={() => submit(code)}
      busy={enter.isPending}
      errorCode={isDeactivated(enter.error) ? undefined : errorCode}
      confirm={
        toReactivate === null
          ? undefined
          : {
              action: 'reactivate',
              busy: enter.isPending,
              errorCode: isDeactivated(enter.error) ? undefined : errorCode,
              onConfirm: () => submit(toReactivate, true),
              onCancel: () => {
                setToReactivate(null)
                enter.reset()
              },
            }
      }
    />
  )
}
