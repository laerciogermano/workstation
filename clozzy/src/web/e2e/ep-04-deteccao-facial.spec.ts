import { readFileSync } from 'node:fs'
import type { Browser, BrowserContext, Page } from '@playwright/test'
import { expect, test } from './support/app'
import { control, expectInCall, join, leave, person, remoteVideo } from './support/call'

// um par de cada vez na fila
test.describe.configure({ mode: 'serial' })

/** foto do protótipo (uso interno), recortada no rosto */
const FACE = `data:image/jpeg;base64,${readFileSync(new URL('./fixtures/face.jpg', import.meta.url)).toString('base64')}`
const DETECTOR_TIMEOUT = 20_000

type Fixture = Window & { showFace: (isVisible: boolean) => void; cameraRequests: number }

/** A câmera vira um desenho: o quadro com rosto ou uma parede lisa. O microfone é o falso do navegador. */
async function drawnCamera(context: BrowserContext) {
  await context.addInitScript((face) => {
    const scope = window as unknown as Fixture
    let isVisible = true
    scope.showFace = (next) => (isVisible = next)
    scope.cameraRequests = 0
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      if (!constraints?.video) return real(constraints)
      scope.cameraRequests++
      const image = new Image()
      image.src = face
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 480
      const draw = () => {
        const pen = canvas.getContext('2d')
        if (!pen) return
        pen.fillStyle = '#8899aa'
        pen.fillRect(0, 0, 640, 480)
        if (isVisible) pen.drawImage(image, 0, 0, 640, 480)
      }
      draw()
      window.setInterval(draw, 66)
      const stream = canvas.captureStream(15)
      if (constraints.audio) {
        const sound = await real({ audio: constraints.audio })
        sound.getAudioTracks().forEach((track) => stream.addTrack(track))
      }
      return stream
    }
  }, FACE)
}

/** Brilho médio do vídeo: preto fica perto de zero. */
const brightness = (page: Page, which: 'remote' | 'self') => {
  const video = which === 'remote' ? remoteVideo(page) : page.locator('button[aria-pressed] video')
  return video.evaluate((element: HTMLVideoElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 24
    const pen = canvas.getContext('2d')
    if (!pen || !element.videoWidth) return -1
    pen.drawImage(element, 0, 0, 32, 24)
    const { data } = pen.getImageData(0, 0, 32, 24)
    let sum = 0
    for (let i = 0; i < data.length; i += 4) sum += (data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0)
    return sum / (32 * 24 * 3)
  })
}
const expectBlack = (page: Page, which: 'remote' | 'self') =>
  expect.poll(() => brightness(page, which), { timeout: DETECTOR_TIMEOUT }).toBeLessThan(10)
const expectPicture = (page: Page, which: 'remote' | 'self') =>
  expect.poll(() => brightness(page, which), { timeout: DETECTOR_TIMEOUT }).toBeGreaterThan(60)

const showFace = (page: Page, isVisible: boolean) =>
  page.evaluate((value) => (window as unknown as Fixture).showFace(value), isVisible)

async function pairWithDrawnCamera(browser: Browser) {
  const ana = await person(browser, 'Ana Júlia', { setup: drawnCamera })
  const rafa = await person(browser, 'Rafa', { setup: drawnCamera })
  await join(ana)
  await join(rafa)
  await expectInCall(ana.page, 'Rafa')
  await expectInCall(rafa.page, 'Ana Júlia')
  return { ana, rafa }
}

test('sem rosto, o seu quadro e o par ficam pretos; com rosto, o vídeo volta', async ({ browser }) => {
  test.setTimeout(90_000)
  const external: string[] = []
  const { ana, rafa } = await pairWithDrawnCamera(browser)
  ana.page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') external.push(url.href)
  })
  await expectPicture(rafa.page, 'remote')
  await expectPicture(ana.page, 'self')
  // RN-18: o aviso aparece só para quem saiu do quadro
  const warning = (page: Page) => page.getByText('Coloque o rosto na câmera.', { exact: false })
  await expect(warning(ana.page)).toHaveCount(0)

  await showFace(ana.page, false)
  await expect(warning(ana.page)).toBeVisible({ timeout: DETECTOR_TIMEOUT })
  await expect(warning(rafa.page)).toHaveCount(0)
  await expectBlack(ana.page, 'self')
  await expectBlack(rafa.page, 'remote')
  // só quem saiu do quadro some
  await expectPicture(ana.page, 'remote')

  await showFace(ana.page, true)
  await expectPicture(ana.page, 'self')
  await expect(warning(ana.page)).toHaveCount(0)
  await expectPicture(rafa.page, 'remote')
  expect(await ana.page.evaluate(() => (window as unknown as Fixture).cameraRequests)).toBe(1)
  expect(external).toEqual([])
  await leave(ana, rafa)
})

test('detector indisponível: o vídeo real segue e a chamada não encerra', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia', {
    setup: async (context) => {
      await drawnCamera(context)
      await context.route(/\.tflite$/, (route) => route.abort())
      await context.addInitScript(() => delete (window as { FaceDetector?: unknown }).FaceDetector)
    },
  })
  const rafa = await person(browser, 'Rafa', { setup: drawnCamera })
  await showFace(ana.page, false)
  const warning = ana.page.waitForEvent('console', {
    predicate: (message) => message.text().startsWith('face gate'),
    timeout: DETECTOR_TIMEOUT,
  })
  await join(ana)
  await join(rafa)
  await warning
  await expectInCall(rafa.page, 'Ana Júlia')
  // a parede lisa continua chegando
  await expectPicture(rafa.page, 'remote')
  await leave(ana, rafa)
})

test('câmera desligada pelo controle fica preta e volta ao religar', async ({ browser }) => {
  test.setTimeout(60_000)
  const phone = { width: 390, height: 844 }
  const ana = await person(browser, 'Ana Júlia', { viewport: phone, setup: drawnCamera })
  const rafa = await person(browser, 'Rafa', { setup: drawnCamera })
  await join(ana)
  await join(rafa)
  await expectInCall(rafa.page, 'Ana Júlia')
  await expectPicture(rafa.page, 'remote')
  await control(ana.page, 'câmera').click()
  await expectBlack(rafa.page, 'remote')
  await control(ana.page, 'câmera').click()
  await expectPicture(rafa.page, 'remote')
  await leave(ana, rafa)
})
