import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { meKey } from '@/app/queryClient'
import { ApiError } from '@/shared/api/http'
import { Avatar } from '@/shared/ui/Avatar'
import { ListRow } from '@/shared/ui/ListRow'
import { Notice } from '@/shared/ui/Notice'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TabBar, accountNavItems } from '@/features/account/legacy/TabBar'
import { Text } from '@/features/account/legacy/Text'
import { TopBar } from '@/shared/ui/TopBar'
import { useMe } from './api'
import { errorMessages } from './messages'
import styles from './account.module.css'

export function AccountHub() {
  const me = useMe()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const retriedUrl = useRef<string | null>(null)

  if (me.isPending) {
    return (
      <div className={styles.stack}>
        <TopBar title="Conta" />
        <Skeleton variant="avatar" />
        <Skeleton variant="row" />
        <Skeleton variant="row" />
      </div>
    )
  }

  if (me.isError) {
    const code = me.error instanceof ApiError ? me.error.code : 'network_error'
    return (
      <div className={styles.stack}>
        <TopBar title="Conta" />
        <Notice tone="error" action={{ label: 'tentar de novo', onPress: () => void me.refetch() }}>
          {errorMessages[code] ?? errorMessages.network_error}
        </Notice>
      </div>
    )
  }

  const account = me.data
  const handle = account.handle ? `@${account.handle}` : '@voce'
  const avatarUrl = account.avatar?.url ?? null

  return (
    <div className={styles.stack}>
      <TopBar title="Conta" />
      <button type="button" className={styles.profile} onClick={() => navigate('/conta/foto')}>
        <Avatar
          src={avatarUrl}
          size="md"
          alt="foto de perfil"
          onError={() => {
            if (!avatarUrl || retriedUrl.current === avatarUrl) return
            retriedUrl.current = avatarUrl
            void queryClient.invalidateQueries({ queryKey: meKey })
          }}
        />
        <span className={styles.profileCopy}>
          <span className={styles.handle}>{handle}</span>
          <Text tone="muted">toque no avatar · foto</Text>
        </span>
      </button>
      <ListRow title="foto de perfil" to="/conta/foto" />
      <ListRow title="completar cadastro" meta="em breve" disabled />
      <ListRow title="crachá / cartão" to="/conta/cracha" />
      <ListRow title="notificações" meta="em breve" disabled />
      <ListRow title="sair" to="/conta/sair" />
      <TabBar items={accountNavItems} activeId="conta" />
    </div>
  )
}
