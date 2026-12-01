import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { Notice } from './Notice'
import styles from './ConfirmSheet.module.css'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  body: string
  /** entre o texto e os botões (a foto da denúncia) */
  media?: ReactNode
  confirmLabel: string
  onConfirm: () => void
  busy?: boolean
  errorCode?: string
}

export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  body,
  media,
  confirmLabel,
  onConfirm,
  busy,
  errorCode,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onOpenChange(false)
      }}
      onClose={() => {
        if (open) onOpenChange(false)
      }}
    >
      <div className={styles.form}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.body}>{body}</p>
        {media}
        {errorCode ? <Notice tone="error">{errorCode}</Notice> : null}
        <div className={styles.actions}>
          <Button loading={busy} onPress={onConfirm}>
            {confirmLabel}
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            onPress={() => {
              if (!busy) onOpenChange(false)
            }}
          >
            cancelar
          </Button>
        </div>
      </div>
    </dialog>
  )
}
