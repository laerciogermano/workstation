import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { codeOf } from '@/shared/api/http'
import { renderBadge } from './badge'
import { meKey } from './keys'
import { badgeQuery, meQuery } from './queries'
import { BadgeView } from './ui/BadgeView'
import { useScreenTitle } from './useScreenTitle'

/** F06: o PNG nasce ao abrir. O toque só baixa. */
export function BadgeScreen() {
  const queryClient = useQueryClient()
  const me = useQuery(meQuery())
  const badge = useQuery(badgeQuery())
  const failedUrl = useRef<string | null>(null)
  const code = badge.data?.code
  const png = useQuery({
    queryKey: ['badge-png', me.data?.id, code],
    enabled: Boolean(me.data && code),
    staleTime: Infinity,
    queryFn: () => renderBadge(me.data, code ?? ''),
  })
  const qr = useQuery({
    queryKey: ['badge-qr', code],
    enabled: Boolean(code),
    staleTime: Infinity,
    queryFn: async () => {
      const qrcode = (await import('qrcode-generator')).default
      const grid = qrcode(0, 'M')
      grid.addData(code ?? '')
      grid.make()
      return {
        count: grid.getModuleCount(),
        isDark: (row: number, column: number) => grid.isDark(row, column),
      }
    },
  })
  useScreenTitle('Cartão de autenticação')

  const loadError = me.isError ? codeOf(me.error) : badge.isError ? codeOf(badge.error) : undefined

  function download() {
    const blob = png.data
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'cartao-clozzy.png'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <BadgeView
      accountId={me.data?.id ?? ''}
      handle={me.data?.handle ?? null}
      avatarUrl={me.data?.avatar?.url}
      qr={qr.data}
      loadError={loadError}
      onRetry={() => {
        void me.refetch()
        void badge.refetch()
      }}
      onDownload={download}
      onAvatarError={() => {
        const url = me.data?.avatar?.url
        if (!url || failedUrl.current === url) return
        failedUrl.current = url
        void queryClient.invalidateQueries({ queryKey: meKey })
      }}
    />
  )
}
