import styles from './QrCode.module.css'

type Props = {
  /** módulos por lado */
  count: number
  isDark: (row: number, column: number) => boolean
}

/** Desenha a matriz de um QR (mesma forma do `qrcode-generator`). Sempre preto no branco. */
export function QrCode({ count, isDark }: Props) {
  let path = ''
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (isDark(row, column)) path += `M${column} ${row}h1v1h-1z`
    }
  }
  return (
    <div className={styles.qr}>
      <svg viewBox={`0 0 ${count} ${count}`} role="img" aria-label="QR code do cartão" shapeRendering="crispEdges">
        <path d={path} />
      </svg>
    </div>
  )
}
