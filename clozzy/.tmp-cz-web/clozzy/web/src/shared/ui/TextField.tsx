import type { InputHTMLAttributes } from 'react'
import styles from './TextField.module.css'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'className'> & {
  label: string
  value: string
  onValueChange: (value: string) => void
}

export function TextField({ label, value, onValueChange, ...input }: Props) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <input
        {...input}
        className={styles.input}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
      />
    </label>
  )
}
