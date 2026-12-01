import type { Browser, BrowserContext, Page } from '@playwright/test'
import { expect, heading } from './app'

export const REPEAT_TIMEOUT = 20_000
export const DESKTOP = { width: 1280, height: 800 }

export type Person = { page: Page; sent: string[]; problems: string[] }

type PersonOptions = {
  viewport?: { width: number; height: number }
  permissions?: ('camera' | 'microphone' | 'geolocation')[]
  geolocation?: { latitude: number; longitude: number }
  /** roda antes de a página carregar */
  setup?: (context: BrowserContext) => Promise<unknown>
}

/** Outro aparelho: contexto próprio, com nome para o par reconhecer. */
export async function person(browser: Browser, name: string, options: PersonOptions = {}): Promise<Person> {
  const { viewport = DESKTOP, permissions, geolocation, setup } = options
  const context = await browser.newContext({
    viewport,
    ...(permissions && { permissions }),
    ...(geolocation && { geolocation }),
  })
  await setup?.(context)
  const page = await context.newPage()
  const sent: string[] = []
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (/content.security.policy/i.test(message.text())) problems.push(message.text())
  })
  page.on('websocket', (socket) => socket.on('framesent', (frame) => sent.push(String(frame.payload))))

  const opened = page.waitForResponse('**/v1/sessions')
  await page.goto('/')
  const { accessToken } = (await (await opened).json()) as { accessToken: string }
  await page.request.patch('/v1/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { displayName: name },
  })
  await page.reload()
  await expect(heading(page, 'Random Call')).toBeVisible()
  return { page, sent, problems }
}

export const control = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const stage = (page: Page) => page.getByRole('region', { name: 'chamada', exact: true })
export const chat = (page: Page) => page.getByRole('region', { name: 'conversa da chamada' })
export const remoteVideo = (page: Page) => page.getByLabel('vídeo da outra pessoa')

export async function join({ page }: Person) {
  await control(page, 'Continuar').click()
}

/** O vídeo do par está chegando e o relógio corre. */
export async function expectInCall(page: Page, peerName: string, timeout = 8_000) {
  await expect(page.getByText(peerName, { exact: true }).first()).toBeVisible({ timeout })
  await expect
    .poll(() => remoteVideo(page).evaluate((video: HTMLVideoElement) => video.videoWidth), { timeout })
    .toBeGreaterThan(0)
  await expect(page.getByLabel('tempo da chamada')).not.toHaveText('00:00')
}

export async function pair(browser: Browser, viewport = DESKTOP) {
  const ana = await person(browser, 'Ana Júlia', { viewport })
  const rafa = await person(browser, 'Rafa')
  await join(ana)
  await join(rafa)
  await expectInCall(ana.page, 'Rafa')
  await expectInCall(rafa.page, 'Ana Júlia')
  return { ana, rafa }
}

export async function leave(...people: Person[]) {
  for (const { page, problems } of people) {
    expect(problems).toEqual([])
    await page.context().close()
  }
}

export async function say(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Mensagem' }).fill(text)
  await control(page, 'Enviar').click()
}
