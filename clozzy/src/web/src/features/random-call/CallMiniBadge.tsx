import { Link } from 'react-router'
import styles from './CallMiniBadge.module.css'

/** Aviso e atalho de volta enquanto a Conta cobre a chamada. */
export function CallMiniBadge() {
  return (
    <Link className={styles.badge} to="/">
      <span className={styles.dot} aria-hidden="true" />
      em chamada · voltar
    </Link>
  )
}
