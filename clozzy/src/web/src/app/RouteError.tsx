import { Lede } from '@/shared/ui/Lede'
import { Screen } from '@/shared/ui/Screen'
import { TopBar } from '@/shared/ui/TopBar'
import styles from './AppShell.module.css'

export function RouteError() {
  return (
    <div className={styles.frame}>
      <Screen header={<TopBar title="Erro" backTo="/" />}>
        <Lede title="Não deu para abrir esta página.">Volte ao início.</Lede>
      </Screen>
    </div>
  )
}
