import { useId } from 'react'
import { Icon, type IconName } from './Icon'
import row from './ListRow.module.css'
import styles from './OptionList.module.css'

export type Option<T extends string> = {
  value: T
  title: string
  meta?: string
  icon?: IconName
}

type Props<T extends string> = {
  /** nome acessível do grupo */
  label: string
  options: Option<T>[]
  value: T
  onValueChange: (value: T) => void
}

/** Escolha única em linhas de lista (rádio nativo: setas e espaço funcionam). */
export function OptionList<T extends string>({ label, options, value, onValueChange }: Props<T>) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value} className={row.row}>
          {option.icon ? (
            <span className={row.iconBox}>
              <Icon name={option.icon} size={20} />
            </span>
          ) : null}
          <span className={row.copy}>
            <span className={row.title}>{option.title}</span>
            {option.meta ? <span className={row.meta}>{option.meta}</span> : null}
          </span>
          <input
            type="radio"
            className={styles.radio}
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onValueChange(option.value)}
          />
        </label>
      ))}
    </div>
  )
}
