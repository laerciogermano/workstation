import type { CallMode } from './callMode'
import styles from './ModeSwitch.module.css'

const MODES = [
  { mode: 'random', label: 'Random Call' },
  { mode: 'nearby', label: 'Pessoas próximas' },
] as const satisfies readonly { mode: CallMode; label: string }[]

type Props = { mode: CallMode; onChange: (mode: CallMode) => void }

/** Escolhe a fila: o mundo todo ou quem está perto. */
export function ModeSwitch({ mode, onChange }: Props) {
  return (
    <div className={styles.switch} role="group" aria-label="quem encontrar">
      {MODES.map((option) => (
        <button
          key={option.mode}
          type="button"
          className={styles.option}
          aria-pressed={option.mode === mode}
          onClick={() => onChange(option.mode)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
