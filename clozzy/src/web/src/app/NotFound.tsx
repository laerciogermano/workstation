import { useScreenTitle } from '@/features/account/useScreenTitle'
import { Lede } from '@/shared/ui/Lede'
import { Screen } from '@/shared/ui/Screen'
import { TopBar } from '@/shared/ui/TopBar'

export function NotFound() {
  useScreenTitle('Página não encontrada')
  return (
    <Screen header={<TopBar title="Página" backTo="/" />}>
      <Lede title="Não encontramos esta página.">Volte ao início.</Lede>
    </Screen>
  )
}
