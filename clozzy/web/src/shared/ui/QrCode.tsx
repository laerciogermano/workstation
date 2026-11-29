import styles from './QrCode.module.css'

const N = 25

function modules(seed: number) {
  let s = seed
  let d = ''
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      s = (s * 48271) % 2147483647
      const finderArea = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)
      if (!finderArea && s % 100 < 47) d += `M${x} ${y}h1v1h-1z`
    }
  }
  return d
}

const finder = (x: number, y: number) =>
  `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`

/** Desenho ilustrativo do hi-fi: não codifica dado e não é lido por câmera. */
export function QrCode({ seed = 7, size = 'md' }: { seed?: number; size?: 'sm' | 'md' }) {
  return (
    <div className={`${styles.qr} ${styles[size]}`}>
      <svg viewBox={`0 0 ${N} ${N}`} role="img" aria-label="QR code ilustrativo" shapeRendering="crispEdges">
        <path d={modules(seed)} />
        <path fillRule="evenodd" d={finder(0, 0) + finder(18, 0) + finder(0, 18)} />
      </svg>
    </div>
  )
}
