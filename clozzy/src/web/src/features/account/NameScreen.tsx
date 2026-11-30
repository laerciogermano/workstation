import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { codeOf } from '@/shared/api/http'
import { showToast } from '@/shared/ui/toastStore'
import { toastMessages } from './messages'
import { useUpdateName } from './mutations'
import { meQuery } from './queries'
import { NameView } from './ui/NameView'
import { useScreenTitle } from './useScreenTitle'

/** F04: salvar o nome e voltar. */
export function NameScreen() {
  const navigate = useNavigate()
  const me = useQuery(meQuery())
  const update = useUpdateName()
  const [draft, setDraft] = useState<string | null>(null)
  const value = draft ?? me.data?.displayName ?? ''
  useScreenTitle('Alterar nome')

  function save() {
    if (!me.data || update.isPending) return
    update.mutate(value, {
      onSuccess: () => {
        showToast(toastMessages.nameSaved)
        void navigate('/conta')
      },
    })
  }

  return (
    <NameView
      value={value}
      onValueChange={setDraft}
      loading={me.isPending}
      loadError={me.isError ? codeOf(me.error) : undefined}
      onRetry={() => void me.refetch()}
      saving={update.isPending}
      errorCode={update.isError ? codeOf(update.error) : undefined}
      onSave={save}
    />
  )
}
