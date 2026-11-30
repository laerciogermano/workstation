import { useId, type InputHTMLAttributes } from 'react'
import styles from './TextField.module.css'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'className'> & {
  label: string
  value: string
  onValueChange: (value: string) => void
  /** id do texto de erro ou de apoio ligado ao campo */
  describedBy?: string
}

export function TextField({ label, value, onValueChange, describedBy, ...input }: Props) {
  const id = useId()
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        {...input}
        id={id}
        aria-describedby={describedBy}
        className={styles.input}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
      />
    </div>
  )
}
