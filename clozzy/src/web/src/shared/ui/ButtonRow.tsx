import type { ReactNode } from 'react'
import styles from './ButtonRow.module.css'

/** Duas ações lado a lado, de mesmo peso (galeria · câmera). */
export function ButtonRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>
}
