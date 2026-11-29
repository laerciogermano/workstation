import type { ElementType, ReactNode } from 'react'
import styles from './Text.module.css'

type Props = {
  as?: ElementType
  tone?: 'ink' | 'muted'
  weight?: 'regular' | 'strong'
  children: ReactNode
}

export function Text({ as: Tag = 'p', tone = 'ink', weight = 'regular', children }: Props) {
  return <Tag className={`${styles.text} ${styles[tone]} ${styles[weight]}`}>{children}</Tag>
}
