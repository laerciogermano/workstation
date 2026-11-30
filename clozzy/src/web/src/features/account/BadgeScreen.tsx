import { useQuery } from '@tanstack/react-query'
import { codeOf } from '@/shared/api/http'
import { brandSlug, getBrand } from '@/shared/brand/brand'
import { showToast } from '@/shared/ui/toastStore'
import { cardText } from './cardText'
import { toastMessages } from './messages'
import { badgeCardQuery, badgeQuery, meQuery } from './queries'
import { BadgeView } from './ui/BadgeView'
import { useAvatarRefresh } from './useAvatarRefresh'
import { useScreenTitle } from './useScreenTitle'

function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // alguns navegadores leem a URL depois do clique
  window.setTimeout(() => URL.revokeObjectURL(url))
}

/** F06: cartão de autenticação. */
export function BadgeScreen() {
  const me = useQuery(meQuery())
  const badge = useQuery(badgeQuery())
  const card = useQuery(badgeCardQuery(me.data, badge.data?.code))
  const refreshAvatar = useAvatarRefresh(me.data?.avatar?.url)
  useScreenTitle('Cartão de autenticação')

  const failed = [me, badge, card].find((query) => query.isError)

  return (
    <BadgeView
      text={me.data ? cardText(me.data) : undefined}
      avatarUrl={me.data?.avatar?.url}
      onAvatarError={refreshAvatar}
      qr={badge.data?.qr}
      loadError={failed?.error ? codeOf(failed.error) : undefined}
      onRetry={() => void Promise.all([me, badge, card].filter((q) => q.isError).map((query) => query.refetch()))}
      canDownload={Boolean(card.data)}
      onDownload={() => {
        if (!card.data) return
        saveFile(card.data, `cartao-${brandSlug(getBrand().name)}.png`)
        showToast(toastMessages.cardSaved)
      }}
    />
  )
}
