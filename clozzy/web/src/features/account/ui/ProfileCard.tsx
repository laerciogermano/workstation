import { Avatar } from '@/shared/ui/Avatar'
import styles from './ProfileCard.module.css'

type Props = {
  avatarUrl?: string | null
  onPhotoPress: () => void
  onAvatarError?: () => void
  name: string
  onNameChange: (name: string) => void
  /** salvar: ao sair do campo ou com Enter */
  onNameCommit: () => void
}

/** Foto e nome (parece texto, mas é campo). */
export function ProfileCard({ avatarUrl, onPhotoPress, onAvatarError, name, onNameChange, onNameCommit }: Props) {
  return (
    <div className={styles.card}>
      <Avatar src={avatarUrl} size="md" alt="trocar foto" onPress={onPhotoPress} onError={onAvatarError} />
      <input
        className={styles.name}
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        onBlur={onNameCommit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        placeholder="Sem nome"
        maxLength={30}
        autoComplete="off"
        aria-label="seu nome"
      />
    </div>
  )
}
