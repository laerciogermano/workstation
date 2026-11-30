import { writeFileSync } from 'node:fs'
import qrcode from 'qrcode-generator'

const WIDTH = 640
const HEIGHT = 480

/** Vídeo y4m com o QR, para a câmera falsa do Chromium. */
export function writeQrVideo(path: string, text: string) {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  const cell = Math.floor((HEIGHT * 0.7) / count)
  const left = Math.floor((WIDTH - cell * count) / 2)
  const top = Math.floor((HEIGHT - cell * count) / 2)

  const luma = Buffer.alloc(WIDTH * HEIGHT, 235)
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (!qr.isDark(row, column)) continue
      for (let y = 0; y < cell; y += 1) {
        const start = (top + row * cell + y) * WIDTH + left + column * cell
        luma.fill(16, start, start + cell)
      }
    }
  }
  const chroma = Buffer.alloc((WIDTH * HEIGHT) / 2, 128)
  const frame = Buffer.concat([Buffer.from('FRAME\n'), luma, chroma])
  const header = Buffer.from(`YUV4MPEG2 W${WIDTH} H${HEIGHT} F10:1 Ip A1:1 C420jpeg\n`)
  writeFileSync(path, Buffer.concat([header, ...Array.from({ length: 10 }, () => frame)]))
}
