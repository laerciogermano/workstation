import type { ComponentProps } from 'react'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import { Screen } from '@/shared/ui/Screen'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TopBar } from '@/shared/ui/TopBar'
import { IdCard } from './IdCard'
import { LoadError } from './LoadError'
import { QrCode } from './QrCode'

type Props = {
  text?: Pick<ComponentProps<typeof IdCard>, 'title' | 'subtitle' | 'footnote'>
  avatarUrl?: string | null
  onAvatarError?: () => void
  /** matriz do código; sem ela o cartão ainda está carregando */
  qr?: ComponentProps<typeof QrCode>
  loadError?: string
  onRetry?: () => void
  /** o PNG já está pronto */
  canDownload?: boolean
  onDownload: () => void
}

/** F06: cartão de autenticação. */
export function BadgeView({ text, avatarUrl, onAvatarError, qr, loadError, onRetry, canDownload, onDownload }: Props) {
  return (
    <Screen
      center
      header={<TopBar title="Cartão de autenticação" backTo="/conta" />}
      dock={
        loadError ? null : (
          <Button icon="download" disabled={!canDownload} onPress={onDownload}>
            Baixar cartão
          </Button>
        )
      }
    >
      {loadError ? (
        <LoadError code={loadError} onRetry={onRetry} />
      ) : text && qr ? (
        <>
          <IdCard {...text} avatarUrl={avatarUrl} onAvatarError={onAvatarError}>
            <QrCode {...qr} />
          </IdCard>
          <Hint align="center">Não compartilhe: quem tem o cartão entra na sua conta.</Hint>
        </>
      ) : (
        <Skeleton variant="block" />
      )}
    </Screen>
  )
}
