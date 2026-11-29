import {
  ChevronLeft,
  ChevronRight,
  Check,
  User,
  Camera,
  Image,
  Contrast,
  CreditCard,
  LogOut,
  Download,
  Shuffle,
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { IconSet } from './types'

const wrap = (Raw: ComponentType<{ size: number; strokeWidth: number }>) =>
  function Glyph({ size }: { size: number }) {
    return <Raw size={size} strokeWidth={1.8} />
  }

export const lucide: IconSet = {
  label: 'Lucide',
  icons: {
    back: wrap(ChevronLeft),
    chev: wrap(ChevronRight),
    check: wrap(Check),
    user: wrap(User),
    camera: wrap(Camera),
    image: wrap(Image),
    theme: wrap(Contrast),
    card: wrap(CreditCard),
    out: wrap(LogOut),
    download: wrap(Download),
    shuffle: wrap(Shuffle),
  },
}
