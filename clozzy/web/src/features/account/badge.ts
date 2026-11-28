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

/** Gera o PNG do crachá (D14: chamar ao abrir F04, após fonts.ready). */
export async function renderBadge(account: Account | undefined): Promise<Blob> {
  await document.fonts.ready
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
  ctx.fillText(id ? `conta · ${id.slice(0, 8)}` : 'conta ativa', WIDTH / 2, 580)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob_failed'))), 'image/png')
  })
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
