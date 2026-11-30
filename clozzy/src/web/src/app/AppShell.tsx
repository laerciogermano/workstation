import { Outlet, useLocation } from 'react-router'
import { AccountLayout } from '@/features/account/ui/AccountLayout'
import { useIsRandomCallDisabled } from '@/features/random-call/availability'
import { MainMenu } from './MainMenu'
import styles from './AppShell.module.css'

/** O menu lateral aparece no Random Call e em F02 (RF-03); as demais usam a coluna central. */
export function AppShell() {
  const { pathname } = useLocation()
  const isDisabled = useIsRandomCallDisabled()

  if (pathname === '/' && !isDisabled) {
    return (
      <div className={styles.frame}>
        <div className={styles.wide}>
          <MainMenu activeId="random-call" />
          <main className={styles.stage}>
            <Outlet />
          </main>
        </div>
      </div>
    )
  }

  const menuId = pathname === '/conta' ? 'configuracoes' : pathname === '/' ? 'inicio' : undefined
  return (
    <div className={styles.frame}>
      <AccountLayout
        menu={menuId ? <MainMenu activeId={menuId} /> : null}
        narrow={pathname === '/conta/cracha'}
      >
        <Outlet />
      </AccountLayout>
    </div>
  )
}
