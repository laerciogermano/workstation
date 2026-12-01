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
  home: (
    <path d="M4 11.5 12 4.5l8 7M6 10v9.5h4.5v-5h3v5H18V10" />
  ),
  shuffle: (
    <path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.7 0 2.8-1.2 3.7-2.7M13.3 9.7C14.200 8.200 15.300 7 17 7h3M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500" />
  ),
  heart: (
    <path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z" />
  ),
  feed: (
    <>
      <rect x="4.5" y="4" width="15" height="7" rx="2.5" />
      <rect x="4.5" y="13" width="15" height="7" rx="2.5" />
    </>
  ),
  shorts: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="4" />
      <path d="M10 9v6l5-3z" />
    </>
  ),
  live: (
    <>
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <path d="M8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5 5.5a9.5 9.5 0 0 0 0 13M19 5.5a9.5 9.5 0 0 1 0 13" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  chat: (
    <path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H8.5z" />
  ),
  plus: (
    <path d="M12 5v14M5 12h14" />
  ),
  x: (
    <path d="M6 6l12 12M18 6L6 18" />
  ),
  send: (
    <>
      <path d="M4.500 12L19.500 5l-5 15-3-6.500z" />
      <path d="M11.500 13.500L19.500 5" />
    </>
  ),
  phone: (
    <path d="M6.500 4.500h3l1.500 4-2 1.500a11 11 0 0 0 5 5l1.500-2 4 1.500v3a2 2 0 0 1-2 2A14 14 0 0 1 4.500 6.500a2 2 0 0 1 2-2z" />
  ),
  skip: (
    <path d="M6 6l8 6-8 6zM17.500 6v12" />
  ),
  video: (
    <>
      <rect x="3.500" y="6.500" width="12" height="11" rx="2.500" />
      <path d="M15.500 10.500l5-3v9l-5-3z" />
    </>
  ),
  videooff: (
    <>
      <rect x="3.500" y="6.500" width="12" height="11" rx="2.500" />
      <path d="M15.500 10.500l5-3v9l-5-3zM4 4l16 16" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3.500" width="6" height="11" rx="3" />
      <path d="M6 11.500a6 6 0 0 0 12 0M12 17.500v3" />
    </>
  ),
  micoff: (
    <>
      <rect x="9" y="3.500" width="6" height="11" rx="3" />
      <path d="M6 11.500a6 6 0 0 0 12 0M12 17.500v3M4 4l16 16" />
    </>
  ),
  flag: (
    <path d="M6 20.5V4.5M6 5h11l-2.5 4L17 13H6" />
  ),
  menu: (
    <path d="M4 7h16M4 12h16M4 17h16" />
  ),
  pin: (
    <>
      <path d="M12 21s-6.500-5.800-6.500-11.200a6.500 6.500 0 0 1 13 0C18.500 15.200 12 21 12 21z" />
      <circle cx="12" cy="9.800" r="2.300" />
    </>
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
