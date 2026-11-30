import type { ReactNode } from 'react'
import { Avatar } from '@/shared/ui/Avatar'
import { BrandLogo } from '@/shared/ui/Brand'
import styles from './IdCard.module.css'

type Props = {
  avatarUrl?: string | null
  onAvatarError?: () => void
  title: string
  subtitle?: ReactNode
  /** conteúdo central (ex.: QrCode) */
  children?: ReactNode
  footnote?: string
}

/** Cartão de autenticação (crachá). */
export function IdCard({ avatarUrl, onAvatarError, title, subtitle, children, footnote }: Props) {
  return (
    <div className={styles.card}>
      <BrandLogo />
      <Avatar src={avatarUrl} size="lg" alt="foto de perfil" onError={onAvatarError} />
      <h2 className={styles.title}>{title}</h2>
      {subtitle ? <p className={styles.small}>{subtitle}</p> : null}
      {children}
      {footnote ? <p className={styles.small}>{footnote}</p> : null}
    </div>
  )
}
