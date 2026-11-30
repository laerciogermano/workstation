import { Toast } from '@/shared/ui/Toast'
import { dismissToast, useCurrentToast } from '@/shared/ui/toastStore'
import styles from './ToastHost.module.css'

/** Um aviso por vez, no topo da janela. */
export function ToastHost() {
  const toast = useCurrentToast()
  return (
    <div className={styles.host}>
      {toast ? <Toast key={toast.id} message={toast.message} onDismiss={dismissToast} /> : null}
    </div>
  )
}
