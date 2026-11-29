import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { meKey } from '@/app/queryClient'
import { ApiError } from '@/shared/api/http'
import { brandSlug, useBrand } from '@/shared/brand/brand'
import { Button } from '@/shared/ui/Button'
import { Notice } from '@/shared/ui/Notice'
import { Skeleton } from '@/shared/ui/Skeleton'
import { TopBar } from '@/shared/ui/TopBar'
import { useMe } from './api'
import { BadgeCard } from './BadgeCard'
import { renderBadge } from './badge'
import { errorMessages } from './messages'
import styles from './account.module.css'

function canShareFile(file: File) {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

export function BadgeScreen() {
  const me = useMe()
  const queryClient = useQueryClient()
  const [png, setPng] = useState<Blob | null>(null)
  const [shareOk, setShareOk] = useState(false)
  const [renderError, setRenderError] = useState(false)
  const retriedUrl = useRef<string | null>(null)
  const { name: brandName } = useBrand()
  const fileName = `cracha-${brandSlug(brandName)}.png`

  useEffect(() => {
    if (!me.data) return
    let cancelled = false
    setRenderError(false)
    void renderBadge(me.data)
      .then((blob) => {
        if (cancelled) return
        setPng(blob)
        const file = new File([blob], fileName, { type: 'image/png' })
        setShareOk(canShareFile(file))
      })
      .catch(() => {
        if (!cancelled) setRenderError(true)
      })
    return () => {
      cancelled = true
    }
  }, [me.data, fileName])

  if (me.isPending) {
    return (
      <div className={styles.stack}>
        <TopBar title="crachá" backTo="/conta" />
        <Skeleton variant="block" />
      </div>
    )
  }

  if (me.isError) {
    const code = me.error instanceof ApiError ? me.error.code : 'network_error'
    return (
      <div className={styles.stack}>
        <TopBar title="crachá" backTo="/conta" />
        <Notice tone="error" action={{ label: 'tentar de novo', onPress: () => void me.refetch() }}>
          {errorMessages[code] ?? errorMessages.network_error}
        </Notice>
      </div>
    )
  }

  const download = () => {
    if (!png) return
    const url = URL.createObjectURL(png)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  const share = async () => {
    if (!png) return
    const file = new File([png], fileName, { type: 'image/png' })
    await navigator.share({ files: [file], title: brandName })
  }

  return (
    <div className={`${styles.stack} ${styles.center}`}>
      <TopBar title="crachá" backTo="/conta" />
      <BadgeCard
        account={me.data}
        onAvatarError={() => {
          const url = me.data.avatar?.url
          if (!url || retriedUrl.current === url) return
          retriedUrl.current = url
          void queryClient.invalidateQueries({ queryKey: meKey })
        }}
      />
      {renderError ? <Notice tone="error">Não deu para gerar o cartão.</Notice> : null}
      <div className={styles.actions}>
        <Button disabled={!png} onPress={download}>
          baixar cartão
        </Button>
        {shareOk ? (
          <Button variant="sec" disabled={!png} onPress={() => void share()}>
            compartilhar
          </Button>
        ) : null}
      </div>
    </div>
  )
}
