import { useEffect, useRef } from 'react'
import { Icon } from './Icon'
import styles from './Toast.module.css'

type Props = {
  message: string
  onDismiss?: () => void
  /** ms até chamar `onDismiss` */
  duration?: number
}

/** Confirmação curta no topo da tela (o pai precisa ser posicionado, como `Screen`). */
export function Toast({ message, onDismiss, duration = 2200 }: Props) {
  const dismiss = useRef(onDismiss)
  useEffect(() => {
    dismiss.current = onDismiss
  })
  useEffect(() => {
    const timer = setTimeout(() => dismiss.current?.(), duration)
    return () => clearTimeout(timer)
  }, [message, duration])

  return (
    <div className={styles.toast} role="status">
      <Icon name="check" size={20} />
      <span>{message}</span>
    </div>
  )
}
