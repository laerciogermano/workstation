import { Avatar } from '@/shared/ui/Avatar'
import { UuidLabel } from '@/features/account/legacy/UuidLabel'
import type { Account } from '@/shared/api/types'
import styles from './account.module.css'

type Props = {
  account: Account
  onAvatarError?: () => void
}

export function BadgeCard({ account, onAvatarError }: Props) {
  const handle = account.handle ? `@${account.handle}` : '@voce'
  return (
    <div className={styles.badge}>
      <Avatar src={account.avatar?.url} size="lg" alt="foto de perfil" onError={onAvatarError} />
      <p className={styles.badgeHandle}>{handle}</p>
      <UuidLabel value={account.id} />
    </div>
  )
}
