import type { ReactNode } from 'react'
import styles from './Button.module.css'

type Props = {
  variant?: 'primary' | 'sec' | 'ghost' | 'text'
  size?: 'sm' | 'md'
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
  onPress?: () => void
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled,
  loading,
  onPress,
  children,
}: Props) {
  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant]} ${styles[size]}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={onPress}
    >
      {children}
    </button>
  )
}
