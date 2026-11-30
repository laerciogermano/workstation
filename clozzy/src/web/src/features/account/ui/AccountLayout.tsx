import type { ReactNode } from 'react'
import styles from './AccountLayout.module.css'

type Props = {
  /** menu lateral do desktop */
  menu?: ReactNode
  /** coluna de 440px (cartão); o padrão é 560px */
  narrow?: boolean
  children: ReactNode
}

/** Menu lateral (desktop) + coluna central. */
export function AccountLayout({ menu, narrow, children }: Props) {
  return (
    <div className={styles.layout}>
      {menu}
      <main className={`${styles.column} ${narrow ? styles.narrow : ''}`}>{children}</main>
    </div>
  )
}
