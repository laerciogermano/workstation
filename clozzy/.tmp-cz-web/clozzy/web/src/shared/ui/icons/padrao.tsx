import type { ReactNode } from 'react'
import { iconNames, type IconName, type IconSet } from './types'

/** Ícones de linha do hi-fi: 24 × 24, traço 1,8, pontas redondas. */
const PATHS = {
  back: <path d="M15 5l-7 7 7 7" />,
  chev: <path d="M10 6l6 6-6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20c1.2-3.6 4-5.3 7.5-5.3s6.3 1.7 7.5 5.3" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3L9.5 5h5l1.7 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  image: (
    <>
      <rect x="4" y="4.5" width="16" height="15" rx="3" />
      <circle cx="9" cy="9.5" r="1.6" />
      <path d="M20 15.5l-4.5-4.5L6 19.5" />
    </>
  ),
  theme: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  card: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
      <path d="M3.5 10h17M7 14.5h4" />
    </>
  ),
  out: (
    <>
      <path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </>
  ),
  download: (
    <>
      <path d="M12 4.5v11M7.5 11l4.5 4.5L16.5 11" />
      <path d="M5 19.5h14" />
    </>
  ),
  shuffle: (
    <path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.7 0 2.8-1.2 3.7-2.7M13.3 9.7C14.2 8.2 15.3 7 17 7h3M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5" />
  ),
} satisfies Record<IconName, ReactNode>

const glyph = (name: IconName) =>
  function Glyph({ size }: { size: number }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {PATHS[name]}
      </svg>
    )
  }

export const padrao: IconSet = {
  label: 'Padrão (hi-fi)',
  icons: Object.fromEntries(iconNames.map((name) => [name, glyph(name)])) as IconSet['icons'],
}
