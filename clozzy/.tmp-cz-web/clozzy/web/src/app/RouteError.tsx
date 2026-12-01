import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Lede } from '@/shared/ui/Lede'
import { Screen } from '@/shared/ui/Screen'
import { TopBar } from '@/shared/ui/TopBar'
import styles from './AppShell.module.css'

export function RouteError() {
  const error = useRouteError()
  const missing = isRouteErrorResponse(error) && error.status === 404
  return (
    <div className={styles.frame}>
      <Screen header={<TopBar title={missing ? 'Página' : 'Erro'} backTo="/" />}>
        <Lede title={missing ? 'Não encontramos esta página.' : 'Não deu para abrir esta página.'}>Volte ao início.</Lede>
      </Screen>
    </div>
  )
}

export function NotFound() {
  return (
    <Screen header={<TopBar title="Página" backTo="/" />}>
      <Lede title="Não encontramos esta página.">Volte ao início.</Lede>
    </Screen>
  )
}
