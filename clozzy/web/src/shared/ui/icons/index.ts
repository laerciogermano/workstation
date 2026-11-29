import { lucide } from './lucide'
import { padrao } from './padrao'
import { phosphor } from './phosphor'
import { tabler } from './tabler'
import type { IconSet, IconSetId } from './types'

/** Para trocar a biblioteca do app: `iconSet` em `src/brand.json`. */
export const ICON_SETS: Record<IconSetId, IconSet> = { padrao, lucide, tabler, phosphor }

export * from './types'
