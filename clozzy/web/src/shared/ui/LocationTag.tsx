import { Icon } from './Icon'
import styles from './LocationTag.module.css'

export function LocationTag({ city }: { city: string }) {
  return (
    <span className={styles.tag}>
      <Icon name="pin" size={11} />
      {city}
    </span>
  )
}
