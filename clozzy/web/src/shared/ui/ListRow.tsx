import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './ListRow.module.css'

type Props = {
  leading?: ReactNode
  title: string
  meta?: string
  trailing?: 'chevron' | ReactNode
  to?: string
  onPress?: () => void
  disabled?: boolean
}

export function ListRow({ leading, title, meta, trailing = 'chevron', to, onPress, disabled }: Props) {
  const body = (
    <>
      {leading ? <span className={styles.leading}>{leading}</span> : null}
      <span className={styles.copy}>
        <span className={styles.title}>{title}</span>
        {meta ? <span className={styles.meta}>{meta}</span> : null}
      </span>
      {trailing === 'chevron' ? (
        <span className={styles.chevron} aria-hidden>
          ›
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
