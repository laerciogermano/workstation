import type { ComponentProps } from 'react'
import { Button } from '@/shared/ui/Button'
import { Screen } from '@/shared/ui/Screen'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TopBar } from '@/shared/ui/TopBar'
import { IdCard } from './IdCard'
import { LoadError } from './LoadError'
import { QrCode } from './QrCode'

type Props = {
  accountId: string
  handle: string | null
  avatarUrl?: string | null
  onAvatarError?: () => void
  /** matriz do código; sem ela o cartão ainda está carregando */
  qr?: ComponentProps<typeof QrCode>
  loadError?: string
  onRetry?: () => void
  onDownload: () => void
}

/** F06: cartão de autenticação. */
export function BadgeView({ accountId, handle, avatarUrl, onAvatarError, qr, loadError, onRetry, onDownload }: Props) {
  return (
    <Screen
      center
      header={<TopBar title="Cartão de autenticação" backTo="/conta" />}
      dock={
        loadError ? null : (
          <Button icon="download" disabled={!qr} onPress={onDownload}>
            Baixar cartão
          </Button>
        )
      }
    >
      {loadError ? (
        <LoadError code={loadError} onRetry={onRetry} />
      ) : qr ? (
        <IdCard
          avatarUrl={avatarUrl}
          onAvatarError={onAvatarError}
          title={handle ? `@${handle}` : '@voce'}
          subtitle={`conta ativa · ${accountId.slice(-8)}`}
          footnote="mostre para entrar com sua conta"
        >
          <QrCode {...qr} />
        </IdCard>
      ) : (
        <Skeleton variant="block" />
      )}
    </Screen>
  )
}
