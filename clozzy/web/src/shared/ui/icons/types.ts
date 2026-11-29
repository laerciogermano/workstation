import type { ComponentType } from 'react'

/** Ícones que o produto usa. Cada biblioteca precisa entregar todos. */
export const iconNames = [
  'back',
  'chev',
  'check',
  'user',
  'camera',
  'image',
  'theme',
  'card',
  'out',
  'download',
  'shuffle',
] as const

export type IconName = (typeof iconNames)[number]

export const iconSetIds = ['padrao', 'lucide', 'tabler', 'phosphor'] as const

export type IconSetId = (typeof iconSetIds)[number]

export type IconSet = {
  label: string
  icons: Record<IconName, ComponentType<{ size: number }>>
}
