import type { ReactNode } from 'react'
import styles from './Lede.module.css'

type Props = {
  title: string
  align?: 'start' | 'center'
  children?: ReactNode
}

/** Título grande + apoio, para telas de momento (entrada, sair). */
export function Lede({ title, align = 'start', children }: Props) {
  return (
    <div className={`${styles.lede} ${styles[align]}`}>
      <h2 className={styles.title}>{title}</h2>
      {children ? <p className={styles.body}>{children}</p> : null}
    </div>
  )
}
