import { useEffect, useState } from 'react'
import styles from './CallClock.module.css'

type Props = {
  /** `null` = a chamada ainda não conectou */
  startedAt: number | null
  /** tempo parado (desligou) */
  endedAt: number | null
}

const pad = (value: number) => String(value).padStart(2, '0')

/** Relógio da chamada em mm:ss. */
export function CallClock({ startedAt, endedAt }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const isRunning = startedAt !== null && endedAt === null

  useEffect(() => {
    if (!isRunning) return
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [isRunning])

  const seconds = startedAt === null ? 0 : Math.max(0, Math.floor(((endedAt ?? now) - startedAt) / 1000))

  return (
    <span className={styles.clock}>
      <span className={styles.dot} aria-hidden="true" />
      <time aria-label="tempo da chamada">
        {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
      </time>
    </span>
  )
}
