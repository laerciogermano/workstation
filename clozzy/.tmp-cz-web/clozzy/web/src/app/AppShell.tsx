import { Outlet, useLocation } from 'react-router'
import { AccountLayout } from '@/features/account/ui/AccountLayout'
import styles from './AppShell.module.css'

export function AppShell() {
  const { pathname } = useLocation()
  const active = pathname.startsWith('/conta') ? 'configuracoes' : 'random-call'
  return (
    <div className={styles.frame}>
      <AccountLayout active={active} narrow={pathname === '/conta/cracha'}>
        <Outlet />
      </AccountLayout>
    </div>
  )
}
