import { Button } from '@/shared/ui/Button'
import { ButtonRow } from '@/shared/ui/ButtonRow'
import { Hint } from '@/shared/ui/Hint'
import { ListRow } from '@/shared/ui/ListRow'
import { Notice } from '@/shared/ui/Notice'
import styles from './PermissionCard.module.css'
import type { MediaKind, MediaProblem } from './useLocalMedia'

const ROWS = [
  { kind: 'camera', title: 'Câmera', icon: 'camera', action: 'Permitir câmera' },
  { kind: 'microphone', title: 'Microfone', icon: 'mic', action: 'Permitir microfone' },
] as const

const PROBLEMS: Record<MediaProblem, string> = {
  denied: 'Câmera ou microfone bloqueado. Libere no ícone ao lado do endereço do site e toque em Continuar.',
  unavailable: 'Não achamos câmera ou microfone livres. Conecte o aparelho, feche outros apps e toque em Continuar.',
}

type Props = {
  granted: Record<MediaKind, boolean>
  problem: MediaProblem | null
  onAllow: (kind: MediaKind) => void
  onDismiss: () => void
  onContinue: () => void
}

/** F01: caixa dentro do vídeo, sem tela de boas-vindas. Segue o tema. */
export function PermissionCard({ granted, problem, onAllow, onDismiss, onContinue }: Props) {
  return (
    <div className={styles.overlay}>
      <div className={styles.card} role="group" aria-label="Libere câmera e microfone">
        <h2 className={styles.title}>libere câmera e microfone</h2>
        <p className={styles.body}>precisamos disso para abrir sua prévia e te conectar na chamada</p>
        <div>
          {ROWS.map(({ kind, title, icon, action }) => (
            <ListRow
              key={kind}
              icon={icon}
              title={title}
              trailing={
                <button
                  type="button"
                  className={styles.allow}
                  aria-label={granted[kind] ? undefined : action}
                  disabled={granted[kind]}
                  onClick={() => onAllow(kind)}
                >
                  {granted[kind] ? 'Permitido' : 'Permitir'}
                </button>
              }
            />
          ))}
        </div>
        {problem ? <Notice tone="error">{PROBLEMS[problem]}</Notice> : null}
        <ButtonRow>
          <Button variant="sec" onPress={onDismiss}>
            Agora não
          </Button>
          <Button onPress={onContinue}>Continuar</Button>
        </ButtonRow>
        <Hint align="center">sem liberar, a chamada não começa</Hint>
      </div>
    </div>
  )
}
