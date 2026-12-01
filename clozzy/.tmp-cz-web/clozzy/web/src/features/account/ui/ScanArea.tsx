import type { ReactNode } from 'react'
import { Icon } from '@/shared/ui/Icon'
import styles from './ScanArea.module.css'

type Props = {
  label: string
  /** vídeo da câmera; sem ele, mostra o ícone */
  children?: ReactNode
}

export function ScanArea({ label, children }: Props) {
  return (
    <div className={styles.area}>
      {children ?? <Icon name="camera" size={40} />}
      <p className={styles.label}>{label}</p>
    </div>
  )
}
