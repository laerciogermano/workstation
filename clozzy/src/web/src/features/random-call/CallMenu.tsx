import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Icon } from '@/shared/ui/Icon'
import styles from './CallMenu.module.css'

/**
 * RN-17: no computador, o menu fica oculto na chamada. Os três traços no canto
 * superior esquerdo o abrem por cima; tocar num item, fora dele ou Esc fecha.
 */
export function CallMenu({ children }: { children: ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null)
  const [isOpen, setOpen] = useState(false)

  useEffect(() => {
    const dialog = drawer.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  /** o próprio `dialog` recebe o clique do fundo */
  function onClick({ target, currentTarget }: MouseEvent) {
    if (target === currentTarget || (target instanceof Element && target.closest('a'))) setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        className={styles.toggle}
        aria-label="abrir menu"
        aria-expanded={isOpen}
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" size={20} />
      </button>
      <dialog ref={drawer} className={styles.drawer} aria-label="menu" onClose={() => setOpen(false)} onClick={onClick}>
        {isOpen ? (
          <div className={styles.panel}>
            <button type="button" className={styles.close} aria-label="fechar menu" onClick={() => setOpen(false)}>
              <Icon name="menu" size={20} />
            </button>
            {children}
          </div>
        ) : null}
      </dialog>
    </>
  )
}
