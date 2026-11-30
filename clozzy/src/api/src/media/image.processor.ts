import { BadRequestException, Injectable, UnsupportedMediaTypeException } from '@nestjs/common'
import sharp, { type Sharp } from 'sharp'

export const AVATAR_SIZE = 512
/** maior lado da captura guardada com a denúncia */
export const EVIDENCE_MAX_SIDE = 1280
/** Trava contra "bomba de descompressão": arquivo pequeno com resolução enorme. */
const MAX_INPUT_PIXELS = 50_000_000

@Injectable()
export class ImageProcessor {
  /** Corrige a orientação, recorta 512×512 e salva WebP sem EXIF (o sharp descarta metadados). */
  async toAvatar(input: Buffer): Promise<Buffer> {
    // confere o conteúdo antes de decodificar: outros formatos nem chegam ao libvips
    const format = formatOf(input)
    if (!format) throw new UnsupportedMediaTypeException()
    return encode(
      sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
        .autoOrient()
        .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' }),
    )
  }

  /** Captura da denúncia (JPEG ou WebP): mantém o quadro inteiro e sai sem EXIF. */
  async toEvidence(input: Buffer): Promise<Buffer> {
    const format = formatOf(input)
    if (format !== 'jpeg' && format !== 'webp') throw new UnsupportedMediaTypeException()
    return encode(
      sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
        .autoOrient()
        .resize(EVIDENCE_MAX_SIDE, EVIDENCE_MAX_SIDE, { fit: 'inside', withoutEnlargement: true }),
    )
  }
}

async function encode(image: Sharp): Promise<Buffer> {
  try {
    return await image.webp({ quality: 85 }).toBuffer()
  } catch {
    throw new BadRequestException({ code: 'validation_error', message: 'Não foi possível ler a imagem.' })
  }
}

function formatOf(data: Buffer): 'jpeg' | 'png' | 'webp' | null {
  const matches = (hex: string, offset = 0) => {
    const expected = Buffer.from(hex, 'hex')
    return data.subarray(offset, offset + expected.length).equals(expected)
  }
  if (matches('ffd8ff')) return 'jpeg'
  if (matches('89504e470d0a1a0a')) return 'png'
  if (matches('52494646') && matches('57454250', 8)) return 'webp' // "RIFF" …. "WEBP"
  return null
}
