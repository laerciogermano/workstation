import { LoadError } from '@/features/account/ui/LoadError'
import type { ReportItem } from '@/shared/api/types'
import { Button } from '@/shared/ui/Button'
import { Lede } from '@/shared/ui/Lede'
import { Screen } from '@/shared/ui/Screen'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TopBar } from '@/shared/ui/TopBar'
import styles from './ReportsView.module.css'

type Props = {
  /** `undefined` = carregando */
  reports?: ReportItem[]
  loadError?: string
  onRetry: () => void
  onPhotoError: () => void
  onRemove: (id: string) => void
}

const dateOf = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function ReportsView({ reports, loadError, onRetry, onPhotoError, onRemove }: Props) {
  return (
    <Screen header={<TopBar title="Denunciados" backTo="/conta" />}>
      {loadError ? (
        <LoadError code={loadError} onRetry={onRetry} />
      ) : !reports ? (
        <>
          <Skeleton variant="row" />
          <Skeleton variant="row" />
        </>
      ) : reports.length === 0 ? (
        <Lede title="ninguém por aqui">quem você denunciar na chamada aparece nesta lista</Lede>
      ) : (
        <ul className={styles.list} aria-label="pessoas denunciadas">
          {reports.map((report) => {
            const name = report.displayName || 'Sem nome'
            return (
              <li key={report.id} className={styles.item}>
                {report.photoUrl ? (
                  <img
                    className={styles.photo}
                    src={report.photoUrl}
                    alt={`foto da denúncia de ${name}`}
                    onError={onPhotoError}
                  />
                ) : (
                  <span className={styles.photo}>sem foto</span>
                )}
                <span className={styles.copy}>
                  <b className={styles.name}>{name}</b>
                  <time className={styles.date} dateTime={report.createdAt}>
                    {dateOf(report.createdAt)}
                  </time>
                </span>
                <Button variant="sec" size="sm" onPress={() => onRemove(report.id)}>
                  remover
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </Screen>
  )
}
