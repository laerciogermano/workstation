import type { Browser, Page } from '@playwright/test'
import { expect, expectAccessible, heading, PHONE, test } from './support/app'

// um par de cada vez na fila
test.describe.configure({ mode: 'serial' })

const REPEAT_TIMEOUT = 20_000
const DESKTOP = { width: 1280, height: 800 }

type Person = { page: Page; sent: string[]; problems: string[] }

type PersonOptions = { viewport?: { width: number; height: number }; permissions?: ('camera' | 'microphone')[] }

/** Outro aparelho: contexto próprio, com nome para o par reconhecer. */
async function person(browser: Browser, name: string, options: PersonOptions = {}): Promise<Person> {
  const { viewport = DESKTOP, permissions } = options
  const context = await browser.newContext(permissions ? { viewport, permissions } : { viewport })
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

const control = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const stage = (page: Page) => page.getByRole('region', { name: 'chamada', exact: true })
const chat = (page: Page) => page.getByRole('region', { name: 'conversa da chamada' })
const remoteVideo = (page: Page) => page.getByLabel('vídeo da outra pessoa')

async function join({ page }: Person) {
  await control(page, 'Continuar').click()
}

/** O vídeo do par está chegando e o relógio corre. */
async function expectInCall(page: Page, peerName: string, timeout = 8_000) {
  await expect(page.getByText(peerName, { exact: true }).first()).toBeVisible({ timeout })
  await expect
    .poll(() => remoteVideo(page).evaluate((video: HTMLVideoElement) => video.videoWidth), { timeout })
    .toBeGreaterThan(0)
  await expect(page.getByLabel('tempo da chamada')).not.toHaveText('00:00')
}

async function pair(browser: Browser, viewport = DESKTOP) {
  const ana = await person(browser, 'Ana Júlia', { viewport })
  const rafa = await person(browser, 'Rafa')
  await join(ana)
  await join(rafa)
  await expectInCall(ana.page, 'Rafa')
  await expectInCall(rafa.page, 'Ana Júlia')
  return { ana, rafa }
}

async function leave(...people: Person[]) {
  for (const { page, problems } of people) {
    expect(problems).toEqual([])
    await page.context().close()
  }
}

async function say(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Mensagem' }).fill(text)
  await control(page, 'Enviar').click()
}

test('F01: pede câmera e microfone antes de entrar na fila', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia')
  const { page } = ana
  await expect(heading(page, 'libere câmera e microfone')).toBeVisible()
  for (const text of ['precisamos disso para abrir sua prévia e te conectar na chamada', 'Câmera', 'Microfone']) {
    await expect(stage(page).getByText(text, { exact: true })).toBeVisible()
  }
  await expect(page.getByText('as mensagens aparecem aqui depois de liberar')).toBeVisible()
  await expect(control(page, 'Pular')).toHaveCount(0)

  await control(page, 'Agora não').click()
  await expect(page.getByText('Sem liberar, a chamada não começa', { exact: true })).toBeVisible()
  expect(ana.sent.filter((frame) => frame.includes('queue.join'))).toEqual([])
  await leave(ana)
})

test('F01: no celular, a chamada montada atrás da caixa', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia', { viewport: PHONE })
  for (const text of ['Aguardando', 'ninguém ainda', 'você']) {
    await expect(ana.page.getByText(text, { exact: true })).toBeVisible()
  }
  await expect(ana.page.getByLabel('tempo da chamada')).toHaveText('00:00')
  await leave(ana)
})

test('F01: já liberados neste navegador, entra na fila sem a caixa', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia', { permissions: ['camera', 'microphone'] })
  await expect(ana.page.getByRole('heading', { name: 'libere câmera e microfone' })).toHaveCount(0)
  await expect(ana.page.getByText('Procurando alguém…')).toBeVisible()
  await leave(ana)
})

test('F01: câmera negada explica como liberar e não entra na fila', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia')
  await ana.page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('negado', 'NotAllowedError'))
  })
  await ana.page.reload()
  await join(ana)
  await expect(ana.page.getByRole('alert')).toContainText('Libere no ícone ao lado do endereço')
  expect(ana.sent.filter((frame) => frame.includes('queue.join'))).toEqual([])
  await leave(ana)
})

test('F02 a F04: dois em vídeo, com a conversa na mesma tela', async ({ browser }) => {
  const { ana, rafa } = await pair(browser)

  for (const name of ['Pular', 'Stop', 'Denunciar']) await expect(control(ana.page, name)).toBeVisible()
  await expect(ana.page.getByRole('navigation', { name: 'principal' })).toBeVisible()
  await expect(ana.page.getByText('As mensagens ficam só nesta chamada.')).toBeVisible()
  await expect(control(ana.page, 'você: arraste ou use as setas para mover seu quadro')).toBeVisible()

  await say(rafa.page, 'oi')
  await expect(chat(ana.page).getByText('oi', { exact: true })).toBeVisible()
  await say(ana.page, 'e aí')
  await expect(chat(rafa.page).getByText('e aí', { exact: true })).toBeVisible()
  await expect(ana.page.getByText('A mensagem fica nesta chamada. A ligação continua.')).toBeVisible()
  await expect(ana.page.getByText('O vídeo da ligação não fica salvo na conversa.')).toBeVisible()
  // o texto vai direto de um navegador ao outro
  expect([...ana.sent, ...rafa.sent].filter((frame) => frame.includes('e aí'))).toEqual([])
  await leave(ana, rafa)
})

test('pular troca o par; parar sai da fila e voltar entra de novo', async ({ browser }) => {
  test.setTimeout(90_000)
  const { ana, rafa } = await pair(browser)

  await control(ana.page, 'Pular').click()
  await expect(ana.page.getByText('Nova pessoa na chamada')).toBeVisible()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  // só os dois na fila: o mesmo par volta depois de 10 s
  await expectInCall(ana.page, 'Rafa', REPEAT_TIMEOUT)
  await expectInCall(rafa.page, 'Ana Júlia', REPEAT_TIMEOUT)

  await control(ana.page, 'Stop').click()
  await expect(ana.page.getByText('Você saiu da fila.')).toBeVisible()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  await control(ana.page, 'Voltar').click()
  await expectInCall(rafa.page, 'Ana Júlia', REPEAT_TIMEOUT)
  await leave(ana, rafa)
})

test('denúncia encerra a chamada e os dois não se encontram de novo', async ({ browser }) => {
  test.setTimeout(60_000)
  const { ana, rafa } = await pair(browser)

  await control(ana.page, 'Denunciar').click()
  const dialog = ana.page.getByRole('dialog')
  const reported = ana.page.waitForResponse('**/v1/random-call/reports')
  await dialog.getByRole('button', { name: 'denunciar' }).click()
  expect((await reported).status()).toBe(201)
  // o quadro do vídeo remoto vai junto
  expect((await reported).request().headers()['content-type']).toContain('multipart/form-data')
  await expect(ana.page.getByText('Denúncia enviada')).toBeVisible()

  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  // espera fixa de propósito: a prova é nada acontecer depois do prazo de repetição
  await ana.page.waitForTimeout(12_000)
  await expect(ana.page.getByText('Procurando alguém…')).toBeVisible()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  await leave(ana, rafa)
})

test('celular: tela cheia, controles na coluna, menu do + e configurações', async ({ browser }) => {
  const { ana, rafa } = await pair(browser, PHONE)
  const { page } = ana

  await expect(page.getByRole('navigation')).toBeHidden()
  for (const name of ['configurações', 'desligar', 'pular', 'câmera', 'inverter', 'mudo', 'denunciar']) {
    await expect(control(page, name)).toBeVisible()
  }
  await expect(control(page, 'Enviar')).toBeVisible()
  await expect(page.getByRole('button', { name: /áudio|emoji/i })).toHaveCount(0)

  const pip = control(page, 'você: arraste ou use as setas para mover seu quadro')
  const before = await pip.boundingBox()
  await pip.hover()
  await page.mouse.down()
  await page.mouse.move(60, 300, { steps: 5 })
  await page.mouse.up()
  expect((await pip.boundingBox())?.x).toBeLessThan(before?.x ?? 0)

  await control(page, 'Menu').click()
  await control(page, 'Foto').click()
  await expect(page.getByText('A foto continua no épico de fotos do Direct.')).toBeVisible()

  await control(page, 'configurações').click()
  await expect(heading(page, 'Configurações')).toBeVisible()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  await leave(ana, rafa)
})

for (const theme of ['preto', 'branco-preto'] as const) {
  for (const [device, viewport] of [['celular', PHONE], ['computador', DESKTOP]] as const) {
    test(`WCAG 2.2 AA na chamada · ${theme} · ${device}`, async ({ browser, browserName }) => {
      test.skip(browserName !== 'chromium', 'o axe lê o mesmo DOM nos dois')
      const ana = await person(browser, 'Ana Júlia', { viewport })
      await ana.page.evaluate((value) => localStorage.setItem('clozzy.tema', value), theme)
      await ana.page.reload()
      await expect(heading(ana.page, 'libere câmera e microfone')).toBeVisible()
      await expectAccessible(ana.page)

      const rafa = await person(browser, 'Rafa')
      await join(ana)
      await join(rafa)
      await expectInCall(ana.page, 'Rafa')
      await say(rafa.page, 'oi')
      await expect(ana.page.getByRole('log', { name: 'mensagens' })).toContainText('oi')
      await expectAccessible(ana.page)

      await control(ana.page, device === 'celular' ? 'desligar' : 'Stop').click()
      await expectAccessible(ana.page)
      await leave(ana, rafa)
    })
  }
}
