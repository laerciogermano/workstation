import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { codeOf } from '@/shared/api/http'
import { useUpdateName } from './mutations'
import { meQuery } from './queries'
import { SettingsView } from './ui/SettingsView'
import { useAvatarRefresh } from './useAvatarRefresh'
import { useIsPhone } from './useIsPhone'
import { useScreenTitle } from './useScreenTitle'

/** F02: Configurações. O nome do cartão salva ao sair do campo ou com Enter. */
export function SettingsScreen() {
  const navigate = useNavigate()
  const isPhone = useIsPhone()
  const me = useQuery(meQuery())
  const update = useUpdateName()
  const refreshAvatar = useAvatarRefresh(me.data?.avatar?.url)
  const [draft, setDraft] = useState<string | null>(null)
  useScreenTitle('Configurações')

  function commit() {
    if (!me.data || draft === null) return
    // descarta o rascunho só se a pessoa não voltou a digitar
    const discard = () => setDraft((current) => (current === draft ? null : current))
    if (draft.trim() === (me.data.displayName ?? '')) {
      discard()
      return
    }
    update.mutate(draft, { onSuccess: discard })
  }

  return (
    <SettingsView
      showBack={isPhone}
      loading={me.isPending}
      loadError={me.isError ? codeOf(me.error) : undefined}
      onRetry={() => void me.refetch()}
      saveError={update.isError ? codeOf(update.error) : undefined}
      avatarUrl={me.data?.avatar?.url}
      onAvatarError={refreshAvatar}
      name={draft ?? me.data?.displayName ?? ''}
      onNameChange={setDraft}
      onNameCommit={commit}
      onPhotoPress={() => void navigate('/conta/foto')}
    />
  )
}
