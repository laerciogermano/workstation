import { useBrand } from '@/shared/brand/brand'
import { ICON_SETS, type IconName } from './icons'

export type { IconName }

type Props = {
  name: IconName
  size?: number
}

/** Desenha o ícone com a biblioteca escolhida na marca. */
export function Icon({ name, size = 24 }: Props) {
  const { iconSet } = useBrand()
  const Glyph = ICON_SETS[iconSet].icons[name]
  return (
    <span aria-hidden="true" data-icon={name} data-icon-set={iconSet} style={{ display: 'inline-flex', flex: 'none' }}>
      <Glyph size={size} />
    </span>
  )
}
