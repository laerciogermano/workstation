import { useState } from 'react'
import { ApiError } from '@/shared/api/http'
import { AvatarEditor } from '@/shared/ui/AvatarEditor'
import { Button } from '@/shared/ui/Button'
import { Notice } from '@/shared/ui/Notice'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TopBar } from '@/shared/ui/TopBar'
import { useMe, useRemoveAvatar, useUploadAvatar } from './api'
import { errorMessages } from './messages'
import styles from './account.module.css'

export function AvatarScreen() {
  const me = useMe()
  const upload = useUploadAvatar()
  const remove = useRemoveAvatar()
  const [file, setFile] = useState<File | null>(null)
  const [localError, setLocalError] = useState<string | undefined>()

  if (me.isPending) {
    return (
      <div className={styles.stack}>
        <TopBar title="foto de perfil" backTo="/conta" />
        <Skeleton variant="avatar" />
      </div>
    )
  }

  if (me.isError) {
    const code = me.error instanceof ApiError ? me.error.code : 'network_error'
    return (
      <div className={styles.stack}>
        <TopBar title="foto de perfil" backTo="/conta" />
        <Notice tone="error" action={{ label: 'tentar de novo', onPress: () => void me.refetch() }}>
          {errorMessages[code] ?? errorMessages.network_error}
        </Notice>
      </div>
    )
  }

  const busy = upload.isPending || remove.isPending
  const apiError =
    (upload.error instanceof ApiError && upload.error.code) ||
    (remove.error instanceof ApiError && remove.error.code) ||
    localError
  const hasAvatar = Boolean(me.data.avatar)

  return (
    <div className={`${styles.stack} ${styles.center}`}>
      <TopBar title="foto de perfil" backTo="/conta" />
      <AvatarEditor
        currentUrl={me.data.avatar?.url ?? null}
        value={file}
        onValueChange={(next) => {
          setLocalError(undefined)
          setFile(next)
        }}
        onInvalid={(code) => setLocalError(code)}
        disabled={busy}
      />
      {apiError ? <Notice tone="error">{errorMessages[apiError] ?? errorMessages.network_error}</Notice> : null}
      <div className={styles.actions}>
        <Button
          disabled={!file}
          loading={upload.isPending}
          onPress={() => {
            if (!file) return
            upload.mutate(file, { onSuccess: () => setFile(null) })
          }}
        >
          salvar foto
        </Button>
        {hasAvatar ? (
          <Button variant="text" loading={remove.isPending} disabled={busy && !remove.isPending} onPress={() => remove.mutate()}>
            remover
          </Button>
        ) : null}
      </div>
    </div>
  )
}
