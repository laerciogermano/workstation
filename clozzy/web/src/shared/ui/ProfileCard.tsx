import { Avatar } from './Avatar'
import { LocationTag } from './LocationTag'
import styles from './ProfileCard.module.css'

type Props = {
  avatarUrl?: string | null
  onPhotoPress: () => void
  onAvatarError?: () => void
  name: string
  /** sem ele o nome é só texto */
  onNameChange?: (name: string) => void
  city?: string
}

const NO_NAME = 'Sem nome'

/** Foto, nome (parece texto, mas é campo) e cidade. */
export function ProfileCard({ avatarUrl, onPhotoPress, onAvatarError, name, onNameChange, city }: Props) {
  return (
    <div className={styles.card}>
      <Avatar src={avatarUrl} size="md" alt="trocar foto" onPress={onPhotoPress} onError={onAvatarError} />
      <div className={styles.copy}>
        {onNameChange ? (
          <input
            className={styles.name}
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder={NO_NAME}
            maxLength={30}
            autoComplete="off"
            aria-label="seu nome"
          />
        ) : (
          <span className={styles.name}>{name || NO_NAME}</span>
        )}
        {city ? <LocationTag city={city} /> : null}
      </div>
    </div>
  )
}
