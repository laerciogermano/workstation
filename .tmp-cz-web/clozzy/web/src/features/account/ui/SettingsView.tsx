import type { ComponentProps } from 'react'
import { Screen } from '@/shared/ui/Screen'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TopBar } from '@/shared/ui/TopBar'
import { LoadError } from './LoadError'
import { ProfileCard } from './ProfileCard'
import { SettingsMenu } from './SettingsMenu'

type Props = ComponentProps<typeof ProfileCard> & {
  /** celular: volta ao Random Call; no desktop o menu lateral faz isso */
  showBack?: boolean
  loading?: boolean
  /** erro ao carregar a conta */
  loadError?: string
  onRetry?: () => void
  /** erro ao salvar o nome */
  saveError?: string
}

/** F02: Configurações. */
export function SettingsView({ showBack, loading, loadError, onRetry, saveError, ...profile }: Props) {
  return (
    <Screen header={<TopBar title="Configurações" backTo={showBack ? '/' : undefined} />}>
      {loading ? (
        <>
          <Skeleton variant="block" />
          <Skeleton variant="row" />
          <Skeleton variant="row" />
        </>
      ) : loadError ? (
        <LoadError code={loadError} onRetry={onRetry} />
      ) : (
        <>
          <ProfileCard {...profile} />
          {saveError ? <LoadError code={saveError} /> : null}
          <SettingsMenu />
        </>
      )}
    </Screen>
  )
}
