import { Button } from '@/shared/ui/Button'
import { ButtonRow } from '@/shared/ui/ButtonRow'
import { Notice } from '@/shared/ui/Notice'
import styles from './PermissionCard.module.css'
import type { LocationProblem } from './useGeolocation'

const PROBLEMS: Record<LocationProblem, string> = {
  denied: 'Localização bloqueada. Libere no ícone ao lado do endereço do site e toque em Tentar de novo.',
  unavailable: 'Não deu para achar sua localização. Ligue o GPS e toque em Tentar de novo.',
}

type Props = {
  problem: LocationProblem
  onRetry: () => void
  onLeave: () => void
}

/** Sem localização não há fila em Pessoas próximas: diz como liberar. */
export function LocationCard({ problem, onRetry, onLeave }: Props) {
  return (
    <div className={styles.overlay}>
      <div className={styles.card} role="group" aria-label="Libere a localização">
        <h2 className={styles.title}>libere a localização</h2>
        <p className={styles.body}>precisamos dela para te parear com quem está perto</p>
        <Notice tone="error">{PROBLEMS[problem]}</Notice>
        <ButtonRow>
          <Button variant="sec" onPress={onLeave}>
            Voltar ao Random Call
          </Button>
          <Button onPress={onRetry}>Tentar de novo</Button>
        </ButtonRow>
      </div>
    </div>
  )
}
