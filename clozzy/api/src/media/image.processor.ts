import { BadRequestException, Injectable, UnsupportedMediaTypeException } from '@nestjs/common'
import sharp from 'sharp'

export const AVATAR_SIZE = 512
/** Trava contra "bomba de descompressão": arquivo pequeno com resolução enorme. */
const MAX_INPUT_PIXELS = 50_000_000

@Injectable()
export class ImageProcessor {
  /** Corrige a orientação, recorta 512×512 e salva WebP sem EXIF (o sharp descarta metadados). */
  async toAvatar(input: Buffer): Promise<Buffer> {
    // confere o conteúdo antes de decodificar: outros formatos nem chegam ao libvips
    if (!isAcceptedImage(input)) throw new UnsupportedMediaTypeException()
    try {
      return await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
        .autoOrient()
        .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
        .webp({ quality: 85 })
        .toBuffer()
    } catch {
      throw new BadRequestException({ code: 'validation_error', message: 'Não foi possível ler a imagem.' })
    }
  }
}

function isAcceptedImage(data: Buffer): boolean {
  const matches = (hex: string, offset = 0) => {
    const expected = Buffer.from(hex, 'hex')
    return data.subarray(offset, offset + expected.length).equals(expected)
  }
  const jpeg = matches('ffd8ff')
  const png = matches('89504e470d0a1a0a')
  const webp = matches('52494646') && matches('57454250', 8) // "RIFF" …. "WEBP"
  return jpeg || png || webp
}
