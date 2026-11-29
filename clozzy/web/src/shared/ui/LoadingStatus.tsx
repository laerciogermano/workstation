import styles from './LoadingStatus.module.css'

export function LoadingStatus({ label }: { label: string }) {
  return (
    <p className={styles.status} role="status">
      <span className={styles.spinner} aria-hidden />
      {label}
    </p>
  )
}
