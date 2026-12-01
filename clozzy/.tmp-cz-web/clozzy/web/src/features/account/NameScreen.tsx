import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { codeOf } from '@/shared/api/http'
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
  useScreenTitle('Alterar nome')
  const value = draft ?? me.data?.displayName ?? ''

  return (
    <NameView
      value={value}
      onValueChange={setDraft}
      saving={update.isPending || me.isPending}
      errorCode={update.isError ? codeOf(update.error) : me.isError ? codeOf(me.error) : undefined}
      onSave={() => update.mutate(value, { onSuccess: () => navigate('/conta') })}
    />
  )
}
