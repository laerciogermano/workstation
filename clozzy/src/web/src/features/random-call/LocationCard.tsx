import { Button } from '@/shared/ui/Button'
import { ButtonRow } from '@/shared/ui/ButtonRow'
import { Notice } from '@/shared/ui/Notice'
import { reloadKeepingMode } from './callMode'
import { isAppleTouch } from './device'
import styles from './PermissionCard.module.css'
import type { LocationProblem } from './useGeolocation'

const PROBLEMS: Record<LocationProblem, string> = {
  denied: 'Localização bloqueada. Libere no ícone ao lado do endereço do site e toque em Tentar de novo.',
  unavailable: 'Não deu para achar sua localização. Ligue o GPS e toque em Tentar de novo.',
}

/** no iPhone não há ícone ao lado do endereço: a liberação fica nos Ajustes (EP03 RN-10) */
const APPLE_STEPS = [
  'Ajustes → Privacidade e Segurança → Serviços de Localização: ligado.',
  'Na mesma tela, Sites do Safari (ou o seu navegador): Durante o Uso.',
  'No Safari, toque em aA → Ajustes do Site → Localização: Permitir.',
]

type Props = {
  problem: LocationProblem
  onRetry: () => void
  onLeave: () => void
}

/** Sem localização não há fila em Pessoas próximas: diz como liberar. */
export function LocationCard({ problem, onRetry, onLeave }: Props) {
  const isAppleDenied = problem === 'denied' && isAppleTouch()

  return (
    <div className={styles.overlay}>
      <div className={styles.card} role="group" aria-label="Libere a localização">
        <h2 className={styles.title}>libere a localização</h2>
        <p className={styles.body}>precisamos dela para te parear com quem está perto</p>
        {isAppleDenied ? (
          <>
            <Notice tone="error">Localização bloqueada. Confira os três itens e toque em Recarregar.</Notice>
            <ol className={styles.steps}>
              {APPLE_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </>
        ) : (
          <Notice tone="error">{PROBLEMS[problem]}</Notice>
        )}
        <ButtonRow>
          <Button variant="sec" onPress={onLeave}>
            Voltar ao Random Call
          </Button>
          <Button onPress={isAppleDenied ? reloadKeepingMode : onRetry}>
            {isAppleDenied ? 'Recarregar' : 'Tentar de novo'}
          </Button>
        </ButtonRow>
      </div>
    </div>
  )
}
