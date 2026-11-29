import type { ReactNode } from 'react'
import { Button } from './Button'
import { Icon, type IconName } from './Icon'
import styles from './Notice.module.css'

type Props = {
  tone?: 'info' | 'error'
  icon?: IconName
  children: ReactNode
  action?: { label: string; onPress: () => void }
}

export function Notice({ tone = 'info', icon, children, action }: Props) {
  return (
    <div className={`${styles.notice} ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      <div className={styles.body}>
        {icon ? <Icon name={icon} size={20} /> : null}
        <div>{children}</div>
      </div>
      {action ? (
        <Button variant="ghost" size="sm" onPress={action.onPress}>
          {action.label}
        </Button>
      ) : null}
    </div>
  )
}
