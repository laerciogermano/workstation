import { Icon } from '@/shared/ui/Icon'
import styles from './PlusMenu.module.css'

type Props = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onPhoto: () => void
}

/** F05 (só celular): o + abre as opções em bolas e vira fechar. */
export function PlusMenu({ isOpen, onOpenChange, onPhoto }: Props) {
  return (
    <div
      className={styles.menu}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onOpenChange(false)
      }}
    >
      <button
        type="button"
        className={styles.toggle}
        aria-label={isOpen ? 'Fechar' : 'Menu'}
        aria-expanded={isOpen}
        onClick={() => onOpenChange(!isOpen)}
      >
        <Icon name={isOpen ? 'x' : 'plus'} />
      </button>
      {isOpen ? (
        <div className={styles.bubbles}>
          <button
            type="button"
            className={styles.bubble}
            onClick={() => {
              onOpenChange(false)
              onPhoto()
            }}
          >
            <Icon name="camera" size={22} />
            <span className={styles.label}>Foto</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
