import { useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { AccountLayout } from '@/features/account/ui/AccountLayout'
import { useIsRandomCallDisabled } from '@/features/random-call/availability'
import { CallHost } from '@/features/random-call/CallHost'
import { CALL_PERSIST_UNDER_ACCOUNT } from '@/features/random-call/flags'
import { MainMenu } from './MainMenu'
import styles from './AppShell.module.css'

/** O menu lateral aparece no Random Call e em F02 (RF-03); as demais usam a coluna central. */
export function AppShell() {
  const { pathname } = useLocation()
  const isDisabled = useIsRandomCallDisabled()
  const [hasMatch, setHasMatch] = useState(false)

  const isCall = pathname === '/' && !isDisabled
  /** RN-11: com par, a Conta abre por cima e a chamada não desmonta */
  const isCovered = CALL_PERSIST_UNDER_ACCOUNT && !isDisabled && hasMatch && /^\/conta(\/|$)/.test(pathname)
  const menuId = pathname === '/conta' ? 'configuracoes' : pathname === '/' ? 'inicio' : undefined

  return (
    <div className={styles.frame}>
      {isCall || isCovered ? (
        <CallHost menu={<MainMenu activeId="random-call" />} isCovered={isCovered} onMatchChange={setHasMatch} />
      ) : null}
      {isCall ? null : (
        <div className={isCovered ? styles.over : styles.page}>
          <AccountLayout menu={menuId ? <MainMenu activeId={menuId} /> : null} narrow={pathname === '/conta/cracha'}>
            <Outlet />
          </AccountLayout>
        </div>
      )}
    </div>
  )
}
