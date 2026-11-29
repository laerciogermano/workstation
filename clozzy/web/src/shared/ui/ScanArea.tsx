import { Icon } from './Icon'
import styles from './ScanArea.module.css'

export function ScanArea({ label }: { label: string }) {
  return (
    <div className={styles.area}>
      <Icon name="camera" size={40} />
      <p className={styles.label}>{label}</p>
    </div>
  )
}
