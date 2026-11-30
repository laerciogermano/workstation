import { Avatar } from '@/shared/ui/Avatar'
import { Icon } from '@/shared/ui/Icon'
import styles from './CallHeader.module.css'
import type { Peer } from './contract'
import { peerName } from './peerName'

type Props = {
  /** `null` = ninguém ainda */
  peer: Peer | null
  /** `tag` sobre o vídeo (celular) · `card` em cima da conversa (computador) */
  variant: 'tag' | 'card'
}

/** Foto, nome e cidade de quem está na chamada. */
export function CallHeader({ peer, variant }: Props) {
  const title = peer ? peerName(peer) : 'Aguardando'
  const city = peer?.city

  return (
    <div className={`${styles.header} ${styles[variant]}`}>
      <Avatar size="sm" src={peer?.avatarUrl} alt={peer ? `foto de ${title}` : 'sem par'} />
      <span className={styles.copy}>
        <b className={styles.name}>{title}</b>
        {peer ? (
          city ? (
            <span className={styles.city}>
              <Icon name="pin" size={11} />
              {city}
            </span>
          ) : null
        ) : (
          <span className={styles.city}>ninguém ainda</span>
        )}
      </span>
    </div>
  )
}
