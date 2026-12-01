import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon, type IconName } from './Icon'
import styles from './ListRow.module.css'

type Props = {
  leading?: ReactNode
  /** ícone na caixa da esquerda (usado quando não há `leading`) */
  icon?: IconName
  title: string
  meta?: string
  trailing?: 'chevron' | ReactNode
  to?: string
  onPress?: () => void
  disabled?: boolean
}

export function ListRow({
  leading,
  icon,
  title,
  meta,
  trailing = 'chevron',
  to,
  onPress,
  disabled,
}: Props) {
  const lead =
    leading ??
    (icon ? (
      <span className={styles.iconBox}>
        <Icon name={icon} size={20} />
      </span>
    ) : null)
  const body = (
    <>
      {lead ? <span className={styles.leading}>{lead}</span> : null}
      <span className={styles.copy}>
        <span className={styles.title}>{title}</span>
        {meta ? <span className={styles.meta}>{meta}</span> : null}
      </span>
      {trailing === 'chevron' ? (
        <span className={styles.chevron}>
          <Icon name="chev" size={18} />
        </span>
      ) : (
        trailing
      )}
    </>
  )

  if (to && !disabled) {
    return (
      <Link className={styles.row} to={to} aria-label={title}>
        {body}
      </Link>
    )
  }

  if (onPress) {
    return (
      <button type="button" className={styles.row} disabled={disabled} aria-label={title} onClick={onPress}>
        {body}
      </button>
    )
  }

  return (
    <div className={`${styles.row} ${disabled ? styles.disabled : ''}`} aria-disabled={disabled || undefined}>
      {body}
    </div>
  )
}
