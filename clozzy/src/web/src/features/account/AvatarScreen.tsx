import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { codeOf } from '@/shared/api/http'
import { showToast } from '@/shared/ui/toastStore'
import { toastMessages } from './messages'
import { useRemoveAvatar, useUploadAvatar } from './mutations'
import { meQuery } from './queries'
import { AvatarView } from './ui/AvatarView'
import { useAvatarRefresh } from './useAvatarRefresh'
import { useScreenTitle } from './useScreenTitle'

type FileError = 'unsupported_media_type' | 'payload_too_large'

/** F03: a foto só é gravada com “Salvar foto”. */
export function AvatarScreen() {
  const me = useQuery(meQuery())
  const upload = useUploadAvatar()
  const remove = useRemoveAvatar()
  const refreshAvatar = useAvatarRefresh(me.data?.avatar?.url)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<FileError>()
  useScreenTitle('Foto de perfil')

  const actionError = upload.error ?? remove.error
  function reset() {
    setFileError(undefined)
    upload.reset()
    remove.reset()
  }
  function done(message: string) {
    setFile(null)
    showToast(message)
  }

  return (
    <AvatarView
      loading={me.isPending}
      loadError={me.isError ? codeOf(me.error) : undefined}
      onRetry={() => void me.refetch()}
      currentUrl={me.data?.avatar?.url ?? null}
      onCurrentError={refreshAvatar}
      value={file}
      onValueChange={(next) => {
        reset()
        setFile(next)
      }}
      onInvalid={(code) => {
        reset()
        setFileError(code)
      }}
      onSave={() => {
        if (!file) return
        reset()
        upload.mutate(file, { onSuccess: () => done(toastMessages.photoSaved) })
      }}
      onRemove={() => {
        reset()
        remove.mutate(undefined, { onSuccess: () => done(toastMessages.photoRemoved) })
      }}
      saving={upload.isPending}
      removing={remove.isPending}
      errorCode={fileError ?? (actionError ? codeOf(actionError) : undefined)}
    />
  )
}
