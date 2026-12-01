import {
  CaretLeftIcon,
  CaretRightIcon,
  CheckIcon,
  UserIcon,
  CameraIcon,
  ImageIcon,
  CircleHalfIcon,
  CreditCardIcon,
  SignOutIcon,
  DownloadSimpleIcon,
  ShuffleIcon,
} from '@phosphor-icons/react'
import type { ComponentType } from 'react'
import type { IconSet } from './types'

const wrap = (Raw: ComponentType<{ size: number }>) =>
  function Glyph({ size }: { size: number }) {
    return <Raw size={size} />
  }

export const phosphor: IconSet = {
  label: 'Phosphor',
  icons: {
    back: wrap(CaretLeftIcon),
    chev: wrap(CaretRightIcon),
    check: wrap(CheckIcon),
    user: wrap(UserIcon),
    camera: wrap(CameraIcon),
    image: wrap(ImageIcon),
    theme: wrap(CircleHalfIcon),
    card: wrap(CreditCardIcon),
    out: wrap(SignOutIcon),
    download: wrap(DownloadSimpleIcon),
    shuffle: wrap(ShuffleIcon),
  },
}
