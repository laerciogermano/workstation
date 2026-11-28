import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './TopBar.module.css'

type Props = {
  title: string
  backTo?: string
  trailing?: ReactNode
}

export function TopBar({ title, backTo, trailing }: Props) {
  return (
    <header className={styles.bar}>
      {backTo ? (
        <Link className={styles.back} to={backTo} aria-label="voltar">
          ←
        </Link>
      ) : (
        <span className={styles.spacer} aria-hidden />
      )}
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.trailing}>{trailing}</div>
    </header>
  )
}
