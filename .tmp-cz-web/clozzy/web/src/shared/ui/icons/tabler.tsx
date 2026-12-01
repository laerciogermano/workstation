import {
  IconChevronLeft,
  IconChevronRight,
  IconCheck,
  IconUser,
  IconCamera,
  IconPhoto,
  IconContrast,
  IconCreditCard,
  IconLogout,
  IconDownload,
  IconArrowsShuffle,
} from '@tabler/icons-react'
import type { ComponentType } from 'react'
import type { IconSet } from './types'

const wrap = (Raw: ComponentType<{ size: number; stroke: number }>) =>
  function Glyph({ size }: { size: number }) {
    return <Raw size={size} stroke={1.8} />
  }

export const tabler: IconSet = {
  label: 'Tabler',
  icons: {
    back: wrap(IconChevronLeft),
    chev: wrap(IconChevronRight),
    check: wrap(IconCheck),
    user: wrap(IconUser),
    camera: wrap(IconCamera),
    image: wrap(IconPhoto),
    theme: wrap(IconContrast),
    card: wrap(IconCreditCard),
    out: wrap(IconLogout),
    download: wrap(IconDownload),
    shuffle: wrap(IconArrowsShuffle),
  },
}
