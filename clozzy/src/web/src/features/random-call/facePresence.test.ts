import { afterEach, describe, expect, test, vi } from 'vitest'
import { ABSENT_AFTER_MS, createPresenceFilter, PRESENT_AFTER_MS } from './facePresence'

describe('createPresenceFilter', () => {
  test('some só depois de 300 ms sem rosto', () => {
    const filter = createPresenceFilter()
    expect(filter(false, 0)).toBe(true)
    expect(filter(false, ABSENT_AFTER_MS - 1)).toBe(true)
    expect(filter(false, ABSENT_AFTER_MS)).toBe(false)
  })

  test('volta depois de 150 ms com rosto', () => {
    const filter = createPresenceFilter(false)
    expect(filter(true, 1_000)).toBe(false)
    expect(filter(true, 1_000 + PRESENT_AFTER_MS - 1)).toBe(false)
    expect(filter(true, 1_000 + PRESENT_AFTER_MS)).toBe(true)
  })

  test('uma leitura isolada não pisca o vídeo', () => {
    const filter = createPresenceFilter()
    expect([filter(false, 0), filter(true, 125), filter(false, 250), filter(false, 500)]).toEqual([
      true,
      true,
      true,
      true,
    ])
  })
})

describe('detectFacePresent', () => {
  const frame = { videoWidth: 640, videoHeight: 480 } as HTMLVideoElement

  afterEach(() => {
    vi.restoreAllMocks()
    delete window.FaceDetector
    vi.resetModules()
  })

  /** O jsdom não desenha: só o detector decide. */
  async function load(detect: () => Promise<unknown[]>) {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: () => {},
    } as unknown as CanvasRenderingContext2D)
    window.FaceDetector = class {
      detect = detect
    }
    return (await import('./facePresence')).detectFacePresent
  }

  test.each([
    [[{}], true],
    [[], false],
  ])('usa o detector do navegador: %o → %s', async (faces, expected) => {
    const detectFacePresent = await load(async () => faces)
    await expect(detectFacePresent(frame)).resolves.toBe(expected)
  })

  test('sem imagem ainda, não decide', async () => {
    const detectFacePresent = await load(async () => [])
    await expect(detectFacePresent({ videoWidth: 0 } as HTMLVideoElement)).resolves.toBeNull()
  })

  test('falha do detector rejeita', async () => {
    const detectFacePresent = await load(() => Promise.reject(new Error('sem suporte')))
    await expect(detectFacePresent(frame)).rejects.toThrow('sem suporte')
  })
})
