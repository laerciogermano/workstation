import type { ReactNode } from 'react'
import { Rail, type RailItem } from '@/shared/ui/Rail'
import styles from './AccountLayout.module.css'

const NAV: RailItem[] = [
  { id: 'random-call', label: 'Random Call', icon: 'shuffle', to: '/' },
  { id: 'configuracoes', label: 'Configurações', icon: 'user', to: '/conta' },
]

type Props = {
  /** com valor, a tela tem o menu lateral no desktop */
  active?: 'random-call' | 'configuracoes'
  /** coluna de 440px (cartão); o padrão é 560px */
  narrow?: boolean
  /** menu em qualquer largura (catálogo) */
  alwaysRail?: boolean
  children: ReactNode
}

/** Menu lateral (desktop) + coluna central. */
export function AccountLayout({ active, narrow, alwaysRail, children }: Props) {
  return (
    <div className={styles.layout}>
      {active ? <Rail items={NAV} activeId={active} always={alwaysRail} /> : null}
      <main className={`${styles.column} ${narrow ? styles.narrow : ''}`}>{children}</main>
    </div>
  )
}
