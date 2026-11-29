import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { codeOf } from '@/shared/api/http'
import { useRemoveAvatar, useUploadAvatar } from './mutations'
import { meQuery } from './queries'
import { AvatarView } from './ui/AvatarView'
import { useScreenTitle } from './useScreenTitle'

/** F03: a foto em envio mostra só o estado de carga. */
export function AvatarScreen() {
  const me = useQuery(meQuery())
  const upload = useUploadAvatar()
  const remove = useRemoveAvatar()
  const [file, setFile] = useState<File | null>(null)
  const [invalid, setInvalid] = useState<'unsupported_media_type' | 'payload_too_large' | undefined>()
  useScreenTitle('Foto de perfil')

  const errorCode = invalid ?? (upload.isError ? codeOf(upload.error) : remove.isError ? codeOf(remove.error) : undefined)

  return (
    <AvatarView
      loading={me.isPending || upload.isPending}
      loadError={me.isError ? codeOf(me.error) : undefined}
      onRetry={() => void me.refetch()}
      currentUrl={me.data?.avatar?.url ?? null}
      value={file}
      onValueChange={(next) => {
        setInvalid(undefined)
        setFile(next)
      }}
      onInvalid={setInvalid}
      onSave={() => {
        if (file) upload.mutate(file, { onSuccess: () => setFile(null) })
      }}
      onRemove={() => remove.mutate()}
      saving={upload.isPending}
      removing={remove.isPending}
      errorCode={errorCode}
    />
  )
}
