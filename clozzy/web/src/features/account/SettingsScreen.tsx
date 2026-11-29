import { useQuery } from '@tanstack/react-query'
import { useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router'
import { codeOf } from '@/shared/api/http'
import { useUpdateName } from './mutations'
import { meQuery } from './queries'
import { SettingsView } from './ui/SettingsView'
import { useScreenTitle } from './useScreenTitle'

function usePhone() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia('(max-width: 767px)')
      query.addEventListener('change', onChange)
      return () => query.removeEventListener('change', onChange)
    },
    () => window.matchMedia('(max-width: 767px)').matches,
  )
}

/** F02: Configurações. O nome do cartão salva ao sair do campo. */
export function SettingsScreen() {
  const navigate = useNavigate()
  const phone = usePhone()
  const me = useQuery(meQuery())
  const update = useUpdateName()
  const [draft, setDraft] = useState<string | null>(null)
  useScreenTitle('Configurações')

  const name = draft ?? me.data?.displayName ?? ''

  function commit() {
    if (!me.data) return
    const next = name.trim()
    if (next === (me.data.displayName ?? '')) return
    update.mutate(next, { onSuccess: () => setDraft(null) })
  }

  return (
    <SettingsView
      showBack={phone}
      loading={me.isPending}
      loadError={me.isError ? codeOf(me.error) : undefined}
      onRetry={() => void me.refetch()}
      saveError={update.isError ? codeOf(update.error) : undefined}
      avatarUrl={me.data?.avatar?.url}
      name={name}
      onNameChange={setDraft}
      onNameCommit={commit}
      onPhotoPress={() => navigate('/conta/foto')}
    />
  )
}
