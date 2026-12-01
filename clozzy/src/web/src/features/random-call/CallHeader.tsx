import { Avatar } from '@/shared/ui/Avatar'
import { Icon } from '@/shared/ui/Icon'
import styles from './CallHeader.module.css'
import type { Peer } from './contract'
import { formatDistance } from './distance'
import { peerName } from './peerName'

type Props = {
  /** `null` = ninguém ainda */
  peer: Peer | null
  /** `tag` sobre o vídeo (celular) · `card` em cima da conversa (computador) */
  variant: 'tag' | 'card'
  /** só no modo Pessoas próximas */
  distanceM?: number | null
}

/** Foto, nome, cidade e distância de quem está na chamada. */
export function CallHeader({ peer, variant, distanceM }: Props) {
  const title = peer ? peerName(peer) : 'Aguardando'
  const distance = typeof distanceM === 'number' ? formatDistance(distanceM) : undefined
  const place = [peer?.city, distance].filter(Boolean).join(' · ')

  return (
    <div className={`${styles.header} ${styles[variant]}`}>
      <Avatar size="sm" src={peer?.avatarUrl} alt={peer ? `foto de ${title}` : 'sem par'} />
      <span className={styles.copy}>
        <b className={styles.name}>{title}</b>
        {peer ? (
          place ? (
            <span className={styles.city}>
              <Icon name="pin" size={11} />
              {place}
            </span>
          ) : null
        ) : (
          <span className={styles.city}>ninguém ainda</span>
        )}
      </span>
    </div>
  )
}
