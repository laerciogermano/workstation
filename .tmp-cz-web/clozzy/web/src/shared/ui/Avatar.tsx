import { Icon } from './Icon'
import styles from './Avatar.module.css'

type Size = 'sm' | 'md' | 'lg' | 'xl'

type Props = {
  src?: string | null
  size?: Size
  alt: string
  onPress?: () => void
  onError?: () => void
}

export function Avatar({ src, size = 'md', alt, onPress, onError }: Props) {
  const className = `${styles.avatar} ${styles[size]}`
  const media = src ? (
    <img className={styles.img} src={src} alt={alt} onError={onError} />
  ) : (
    <span className={styles.placeholder} role="img" aria-label={alt}>
      <Icon name="user" />
    </span>
  )

  if (onPress) {
    return (
      <button type="button" className={className} aria-label={alt} onClick={onPress}>
        {media}
      </button>
    )
  }

  return <span className={className}>{media}</span>
}
