import styles from './Skeleton.module.css'

type Props = {
  variant?: 'avatar' | 'row' | 'block'
}

export function Skeleton({ variant = 'block' }: Props) {
  return <span className={`${styles.skeleton} ${styles[variant]}`} aria-hidden />
}
