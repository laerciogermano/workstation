import type { Account } from '@/shared/api/types'
import { getBrand } from '@/shared/brand/brand'
import { cardText } from './cardText'
import { buildQr, type QrMatrix } from './qr'

const WIDTH = 720
const HEIGHT = 960
const CENTER = WIDTH / 2
const LOGO_HEIGHT = 56
const AVATAR_SIZE = 200
const QR_SIZE = 256
const QR_TOP = 518
/** margem branca, em módulos, para o leitor achar o código */
const QR_QUIET_MODULES = 2.5
const COLORS = { page: '#000000', card: '#141414', title: '#FFFFFF', muted: '#8C8C8C', placeholder: '#222222' }

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('image_load_failed'))
    image.src = url
  })
}

/** Pela rede, com CORS: o canvas não pode ficar “sujo”. `null` = sem foto no cartão. */
async function loadAvatar(url: string): Promise<HTMLImageElement | null> {
  try {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) return null
    const objectUrl = URL.createObjectURL(await response.blob())
    try {
      return await loadImage(objectUrl)
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  } catch {
    return null
  }
}

async function drawBrand(ctx: CanvasRenderingContext2D) {
  const { name, logo } = getBrand()
  const source = logo.dark ?? logo.light
  const image = source ? await loadImage(source).catch(() => null) : null
  if (image) {
    const width = (image.naturalWidth / image.naturalHeight) * LOGO_HEIGHT
    ctx.drawImage(image, CENTER - width / 2, 104, width, LOGO_HEIGHT)
    return
  }
  ctx.fillStyle = COLORS.title
  ctx.font = '900 48px Gabarito, system-ui, sans-serif'
  ctx.fillText(name, CENTER, 148)
}

function drawAvatar(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null) {
  const top = 192
  ctx.save()
  ctx.beginPath()
  ctx.arc(CENTER, top + AVATAR_SIZE / 2, AVATAR_SIZE / 2, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = COLORS.placeholder
  ctx.fillRect(CENTER - AVATAR_SIZE / 2, top, AVATAR_SIZE, AVATAR_SIZE)
  if (image) ctx.drawImage(image, CENTER - AVATAR_SIZE / 2, top, AVATAR_SIZE, AVATAR_SIZE)
  ctx.restore()
}

function drawQr(ctx: CanvasRenderingContext2D, qr: QrMatrix) {
  // módulos em pixels inteiros: sem emenda entre eles
  const cell = Math.floor(QR_SIZE / qr.count)
  const size = cell * qr.count
  const left = CENTER - size / 2
  const quiet = Math.round(cell * QR_QUIET_MODULES)
  const top = QR_TOP + quiet
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(left - quiet, QR_TOP, size + quiet * 2, size + quiet * 2)
  ctx.fillStyle = '#000000'
  for (let row = 0; row < qr.count; row += 1) {
    for (let column = 0; column < qr.count; column += 1) {
      if (qr.isDark(row, column)) ctx.fillRect(left + column * cell, top + row * cell, cell, cell)
    }
  }
}

/** Cartão em PNG, na ordem da tela: logo, foto, @, conta, QR e rodapé. */
export async function renderBadge(account: Account, code: string): Promise<Blob> {
  await document.fonts.ready
  const [qr, avatar] = await Promise.all([
    buildQr(code),
    account.avatar ? loadAvatar(account.avatar.url) : Promise.resolve(null),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas_unavailable')

  ctx.fillStyle = COLORS.page
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.fillStyle = COLORS.card
  ctx.beginPath()
  ctx.roundRect(40, 56, WIDTH - 80, HEIGHT - 112, 32)
  ctx.fill()

  const text = cardText(account)
  ctx.textAlign = 'center'
  await drawBrand(ctx)
  drawAvatar(ctx, avatar)
  ctx.fillStyle = COLORS.title
  ctx.font = '900 44px Gabarito, system-ui, sans-serif'
  ctx.fillText(text.title, CENTER, 450)
  ctx.fillStyle = COLORS.muted
  ctx.font = '400 26px Figtree, system-ui, sans-serif'
  ctx.fillText(text.subtitle, CENTER, 490)
  drawQr(ctx, qr)
  ctx.fillStyle = COLORS.muted
  ctx.fillText(text.footnote, CENTER, 872)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob_failed'))), 'image/png')
  })
}
