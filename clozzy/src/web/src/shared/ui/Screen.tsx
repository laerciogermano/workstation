import type { ReactNode } from 'react'
import styles from './Screen.module.css'

type Props = {
  header?: ReactNode
  /** centraliza o conteúdo (entrada, foto, crachá) */
  center?: boolean
  /** ações presas na base */
  dock?: ReactNode
  /** menu embaixo */
  nav?: ReactNode
  children: ReactNode
}

/** Estrutura de uma tela: topo · corpo rolável · ações · menu. */
export function Screen({ header, center, dock, nav, children }: Props) {
  return (
    <div className={styles.screen}>
      {header ? <div className={styles.header}>{header}</div> : null}
      <div className={`${styles.body} ${center ? styles.center : ''}`}>{children}</div>
      {dock ? <div className={styles.dock}>{dock}</div> : null}
      {nav}
    </div>
  )
}
