import { Outlet, useLocation } from 'react-router'
import { Rail, accountNavItems } from '@/features/account/legacy/TabBar'
import styles from './AppShell.module.css'

export function AppShell() {
  const { pathname } = useLocation()
  const hub = pathname === '/conta'

  return (
    <div className={hub ? styles.withRail : styles.solo}>
      {hub ? <Rail items={accountNavItems} activeId="conta" /> : null}
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
