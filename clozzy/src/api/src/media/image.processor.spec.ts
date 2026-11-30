import { BadRequestException, UnsupportedMediaTypeException } from '@nestjs/common'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { ImageProcessor } from './image.processor.js'

const image = (width = 800, height = 600) =>
  sharp({ create: { width, height, channels: 3, background: '#e0005a' } })

describe('ImageProcessor', () => {
  const processor = new ImageProcessor()

  it.each(['jpeg', 'png', 'webp'] as const)('%s vira WebP 512×512', async (format) => {
    const out = await processor.toAvatar(await image().toFormat(format).toBuffer())
    await expect(sharp(out).metadata()).resolves.toMatchObject({ format: 'webp', width: 512, height: 512 })
  })

  it('aplica a orientação e remove o EXIF', async () => {
    // metade de cima vermelha; orientação 6 = girar 90° no sentido horário
    const input = await sharp({ create: { width: 600, height: 600, channels: 3, background: '#0000ff' } })
      .composite([{ input: await image(600, 300).png().toBuffer(), top: 0, left: 0 }])
      .jpeg()
      .withExif({ IFD0: { Copyright: 'segredo' } })
      .withMetadata({ orientation: 6 })
      .toBuffer()
    expect((await sharp(input).metadata()).exif).toBeDefined()

    const out = await processor.toAvatar(input)
    const meta = await sharp(out).metadata()
    expect(meta.exif).toBeUndefined()
    expect(meta.orientation).toBeUndefined()
    // depois de girar, o vermelho fica à direita
    const { data } = await sharp(out).extract({ left: 400, top: 256, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true })
    expect(data[0]).toBeGreaterThan(180)
    expect(data[2]).toBeLessThan(150)
  })

  it.each([
    ['gif', Buffer.from('GIF89a')],
    ['svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ['vazio', Buffer.alloc(0)],
  ])('415 para %s', async (_, input) => {
    await expect(processor.toAvatar(input)).rejects.toThrow(UnsupportedMediaTypeException)
  })

  it('400 para imagem corrompida', async () => {
    await expect(processor.toAvatar(Buffer.from('ffd8ff0000000000', 'hex'))).rejects.toThrow(BadRequestException)
  })

  it('400 para resolução acima do limite', async () => {
    const huge = await image(8000, 7000).png({ compressionLevel: 9 }).toBuffer()
    await expect(processor.toAvatar(huge)).rejects.toThrow(BadRequestException)
  })

  it('a captura da denúncia mantém a proporção, limita o tamanho e remove o EXIF', async () => {
    const input = await image(2000, 1000).jpeg().withExif({ IFD0: { Copyright: 'segredo' } }).toBuffer()
    const meta = await sharp(await processor.toEvidence(input)).metadata()
    expect(meta).toMatchObject({ format: 'webp', width: 1280, height: 640 })
    expect(meta.exif).toBeUndefined()
  })

  it('a captura não amplia um quadro pequeno', async () => {
    const out = await processor.toEvidence(await image(320, 240).webp().toBuffer())
    await expect(sharp(out).metadata()).resolves.toMatchObject({ width: 320, height: 240 })
  })

  it('415 para captura fora de JPEG e WebP', async () => {
    const png = await image(10, 10).png().toBuffer()
    await expect(processor.toEvidence(png)).rejects.toThrow(UnsupportedMediaTypeException)
  })
})
