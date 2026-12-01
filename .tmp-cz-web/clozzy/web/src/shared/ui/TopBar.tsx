import type { ReactNode } from 'react'
import { IconButton } from './IconButton'
import styles from './TopBar.module.css'

type Props = {
  title: string
  backTo?: string
  /** voltar sem rota fixa (ex.: histórico) */
  onBack?: () => void
  trailing?: ReactNode
}

/** Sem voltar, o título fica grande (tela raiz). */
export function TopBar({ title, backTo, onBack, trailing }: Props) {
  const hasBack = Boolean(backTo || onBack)
  return (
    <header className={styles.bar}>
      {hasBack ? <IconButton icon="back" label="voltar" to={backTo} onPress={onBack} /> : null}
      <h1 className={hasBack ? styles.title : `${styles.title} ${styles.big}`}>{title}</h1>
      {trailing ? <div className={styles.trailing}>{trailing}</div> : null}
    </header>
  )
}
