import styles from './UuidLabel.module.css'

type Props = {
  value: string
}

function truncate(value: string) {
  if (value.length <= 12) return value
  return `${value.slice(0, 8)}…${value.slice(-4)}`
}

/** Sempre Account.id — nunca clientUuid. */
export function UuidLabel({ value }: Props) {
  return (
    <code className={styles.label} title={value}>
      {truncate(value)}
    </code>
  )
}
