import type { ReactNode } from 'react'
import styles from './Hint.module.css'

export function Hint({ align = 'start', children }: { align?: 'start' | 'center'; children: ReactNode }) {
  return <p className={`${styles.hint} ${styles[align]}`}>{children}</p>
}
