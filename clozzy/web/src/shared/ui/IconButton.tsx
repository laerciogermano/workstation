import { Link } from 'react-router'
import { Icon, type IconName } from './Icon'
import styles from './IconButton.module.css'

type Props = {
  icon: IconName
  /** nome acessível (obrigatório: o botão não tem texto) */
  label: string
  variant?: 'plain' | 'solid' | 'primary'
  /** ponto de novidade */
  dot?: boolean
  to?: string
  onPress?: () => void
  disabled?: boolean
}

export function IconButton({ icon, label, variant = 'plain', dot, to, onPress, disabled }: Props) {
  const className = `${styles.button} ${styles[variant]} ${dot ? styles.dot : ''}`
  if (to && !disabled) {
    return (
      <Link className={className} to={to} aria-label={label}>
        <Icon name={icon} />
      </Link>
    )
  }
  return (
    <button type="button" className={className} aria-label={label} disabled={disabled} onClick={onPress}>
      <Icon name={icon} />
    </button>
  )
}
