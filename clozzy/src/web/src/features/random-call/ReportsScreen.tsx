import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useScreenTitle } from '@/features/account/useScreenTitle'
import { codeOf } from '@/shared/api/http'
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { showToast } from '@/shared/ui/toastStore'
import { removeReport, reportsKey, reportsQuery } from './reports'
import { ReportsView } from './ReportsView'

/** RN-20: quem a conta denunciou. Remover apaga a foto e libera o par. */
export function ReportsScreen() {
  const queryClient = useQueryClient()
  const reports = useQuery(reportsQuery())
  const [target, setTarget] = useState<string | null>(null)
  useScreenTitle('Denunciados')

  const removal = useMutation({
    mutationFn: removeReport,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: reportsKey })
      setTarget(null)
      showToast('Denúncia removida')
    },
  })

  function close() {
    setTarget(null)
    removal.reset()
  }

  return (
    <>
      <ReportsView
        reports={reports.data}
        loadError={reports.isError ? codeOf(reports.error) : undefined}
        onRetry={() => void reports.refetch()}
        // a foto vence em 1 h: pede a lista de novo
        onPhotoError={() => void reports.refetch()}
        onRemove={setTarget}
      />
      <ConfirmSheet
        open={target !== null}
        onOpenChange={close}
        title="Remover denúncia?"
        body="A foto é apagada e vocês podem se encontrar de novo."
        confirmLabel="remover"
        onConfirm={() => target && removal.mutate(target)}
        busy={removal.isPending}
        errorCode={removal.isError ? 'Não deu para remover a denúncia. Tente de novo.' : undefined}
      />
    </>
  )
}
