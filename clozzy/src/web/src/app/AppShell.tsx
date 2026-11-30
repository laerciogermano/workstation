import { Outlet, useLocation } from 'react-router'
import { AccountLayout } from '@/features/account/ui/AccountLayout'
import styles from './AppShell.module.css'

/** O menu lateral aparece só em F02 (RF-03); as demais usam a coluna central. */
export function AppShell() {
  const { pathname } = useLocation()
  return (
    <div className={styles.frame}>
      <AccountLayout active={pathname === '/conta' ? 'configuracoes' : undefined} narrow={pathname === '/conta/cracha'}>
        <Outlet />
      </AccountLayout>
    </div>
  )
}
