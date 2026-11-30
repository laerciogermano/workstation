import type { ComponentProps } from 'react'
import { AvatarEditor } from '@/shared/ui/AvatarEditor'
import { Button } from '@/shared/ui/Button'
import { LoadingStatus } from '@/shared/ui/LoadingStatus'
import { Screen } from '@/shared/ui/Screen'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TopBar } from '@/shared/ui/TopBar'
import { LoadError } from './LoadError'

type Editor = Pick<
  ComponentProps<typeof AvatarEditor>,
  'currentUrl' | 'value' | 'onValueChange' | 'onInvalid' | 'onCurrentError'
>

type Props = Editor & {
  onSave: () => void
  onRemove: () => void
  saving?: boolean
  removing?: boolean
  loading?: boolean
  loadError?: string
  onRetry?: () => void
  /** erro de arquivo, envio ou remoção */
  errorCode?: string
}

/** F03: foto de perfil. */
export function AvatarView({
  onSave,
  onRemove,
  saving,
  removing,
  loading,
  loadError,
  onRetry,
  errorCode,
  ...editor
}: Props) {
  const ready = !loading && !loadError && !saving
  const busy = saving || removing
  return (
    <Screen
      center
      header={<TopBar title="Foto de perfil" backTo="/conta" />}
      dock={
        ready ? (
          <>
            <Button disabled={!editor.value || busy} onPress={onSave}>
              Salvar foto
            </Button>
            {editor.currentUrl ? (
              <Button variant="text" loading={removing} disabled={busy} onPress={onRemove}>
                Remover foto
              </Button>
            ) : null}
          </>
        ) : null
      }
    >
      {loading || saving ? <Skeleton variant="avatar" /> : null}
      {saving ? <LoadingStatus label="Enviando a foto…" /> : null}
      {loadError ? <LoadError code={loadError} onRetry={onRetry} /> : null}
      {ready ? (
        <>
          <AvatarEditor
            {...editor}
            disabled={busy}
            hint="É ela que aparece para quem você puxa assunto."
            galleryLabel="Galeria"
            cameraLabel="Câmera"
          />
          {errorCode ? <LoadError code={errorCode} /> : null}
        </>
      ) : null}
    </Screen>
  )
}
