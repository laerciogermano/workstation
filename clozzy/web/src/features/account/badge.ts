import type { Account } from '@/shared/api/types'

const WIDTH = 720
const HEIGHT = 960

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('avatar_load_failed'))
    img.src = url
  })
}

/** Gera o PNG do crachá ao abrir F06, depois de `document.fonts.ready`. */
export async function renderBadge(account: Account | undefined, code: string): Promise<Blob> {
  await document.fonts.ready
  const qrcode = (await import('qrcode-generator')).default
  const qr = qrcode(0, 'M')
  qr.addData(code)
  qr.make()
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas_unavailable')

  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  ctx.fillStyle = '#141414'
  roundRect(ctx, 48, 80, WIDTH - 96, HEIGHT - 160, 28)
  ctx.fill()

  const handle = account?.handle ? `@${account.handle}` : '@voce'
  const id = account?.id ?? ''

  if (account?.avatar?.url) {
    try {
      const img = await loadImage(account.avatar.url)
      const size = 208
      const x = (WIDTH - size) / 2
      const y = 220
      ctx.save()
      ctx.beginPath()
      ctx.arc(WIDTH / 2, y + size / 2, size / 2, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()
      ctx.drawImage(img, x, y, size, size)
      ctx.restore()
    } catch {
      drawPlaceholder(ctx)
    }
  } else {
    drawPlaceholder(ctx)
  }

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 48px Gabarito, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(handle, WIDTH / 2, 520)

  ctx.fillStyle = '#8C8C8C'
  ctx.font = '600 28px Figtree, system-ui, sans-serif'
  ctx.fillText(id ? `conta ativa · ${id.slice(-8)}` : 'conta ativa', WIDTH / 2, 580)
  drawQr(ctx, qr)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob_failed'))), 'image/png')
  })
}

function drawQr(ctx: CanvasRenderingContext2D, qr: { getModuleCount: () => number; isDark: (row: number, column: number) => boolean }) {
  const count = qr.getModuleCount()
  const size = 300
  const cell = size / count
  const x0 = (WIDTH - size) / 2
  const y0 = 620
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(x0 - 16, y0 - 16, size + 32, size + 32)
  ctx.fillStyle = '#000000'
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (qr.isDark(row, column)) ctx.fillRect(x0 + column * cell, y0 + row * cell, cell + 0.5, cell + 0.5)
    }
  }
}

function drawPlaceholder(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#222222'
  ctx.beginPath()
  ctx.arc(WIDTH / 2, 324, 104, 0, Math.PI * 2)
  ctx.fill()
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
