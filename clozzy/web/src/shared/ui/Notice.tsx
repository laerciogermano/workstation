import type { ReactNode } from 'react'
import { Button } from './Button'
import styles from './Notice.module.css'

type Props = {
  tone?: 'info' | 'error'
  children: ReactNode
  action?: { label: string; onPress: () => void }
}

export function Notice({ tone = 'info', children, action }: Props) {
  return (
    <div className={`${styles.notice} ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      <div className={styles.body}>{children}</div>
      {action ? (
        <Button variant="ghost" size="sm" onPress={action.onPress}>
          {action.label}
        </Button>
      ) : null}
    </div>
  )
}
