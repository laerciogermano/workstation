import { Icon } from '@/shared/ui/Icon'
import styles from './LikeFeedback.module.css'

type Props = { peerName: string; peerLiked: boolean; isMutual: boolean }

/** Sobre o vídeo: o coração de quem curtiu e o aviso quando os dois se curtem. A chamada segue. */
export function LikeFeedback({ peerName, peerLiked, isMutual }: Props) {
  return (
    <>
      {peerLiked ? (
        <span className={styles.heart} data-testid="coracao" aria-hidden="true">
          <Icon name="heart" size={72} />
        </span>
      ) : null}
      <p className={styles.notice} role="status" aria-label="curtidas">
        {isMutual ? (
          <span className={styles.mutual}>Vocês se curtiram</span>
        ) : peerLiked ? (
          <span className={styles.hidden}>{peerName || 'A outra pessoa'} curtiu você</span>
        ) : null}
      </p>
    </>
  )
}
