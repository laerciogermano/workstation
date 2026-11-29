import { Link } from 'react-router'
import { Icon, type IconName } from './Icon'
import styles from './IconButton.module.css'

type Props = {
  icon: IconName
  /** nome acessível (obrigatório: o botão não tem texto) */
  label: string
  to?: string
  onPress?: () => void
}

export function IconButton({ icon, label, to, onPress }: Props) {
  if (to) {
    return (
      <Link className={styles.button} to={to} aria-label={label}>
        <Icon name={icon} />
      </Link>
    )
  }
  return (
    <button type="button" className={styles.button} aria-label={label} onClick={onPress}>
      <Icon name={icon} />
    </button>
  )
}
