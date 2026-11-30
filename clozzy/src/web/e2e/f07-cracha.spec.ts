import { chromium } from '@playwright/test'
import { createAccount, expect, heading, openSettings, signOut, test } from './support/app'
import { writeQrVideo } from './support/qr'

test('Cenário: entrar pelo código', async ({ page, request }) => {
  const { code } = await createAccount(request, 'Dona do crachá')
  await signOut(page)
  await page.getByRole('button', { name: 'Entrar com crachá' }).click()
  await expect(page.getByText('a sessão fica vinculada ao uuid desta conta')).toBeVisible()

  await page.getByRole('button', { name: 'Digitar código' }).click()
  const field = page.getByRole('textbox', { name: 'Código do cartão' })
  await field.fill('0000-0000-0000-0000')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Código inválido')

  await field.fill(code.replaceAll('-', '').toLowerCase())
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(heading(page, 'Início')).toBeVisible()
  await page.getByRole('button', { name: 'Configurações' }).click()
  await expect(page.getByRole('textbox', { name: 'seu nome' })).toHaveValue('Dona do crachá')

  // o aparelho continua na conta do crachá
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'seu nome' })).toHaveValue('Dona do crachá')
})

test('Cenário: entrar pelo QR', async ({ browserName, request, baseURL }, testInfo) => {
  test.skip(browserName !== 'chromium', 'só o Chromium aceita um vídeo como câmera')
  const { code } = await createAccount(request, 'Dona do QR')
  const video = testInfo.outputPath('qr.y4m')
  writeQrVideo(video, code)

  const browser = await chromium.launch({
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${video}`],
  })
  try {
    const context = await browser.newContext({ baseURL, permissions: ['camera'] })
    const page = await context.newPage()
    const external: string[] = []
    page.on('request', (sent) => {
      const url = new URL(sent.url())
      if (url.protocol.startsWith('http') && url.hostname !== 'localhost') external.push(sent.url())
    })
    await signOut(page)
    await page.getByRole('button', { name: 'Entrar com crachá' }).click()
    await page.getByRole('button', { name: 'Usar câmera' }).click()

    await expect(heading(page, 'Início')).toBeVisible({ timeout: 15_000 })
    await page.getByRole('button', { name: 'Configurações' }).click()
    await expect(page.getByRole('textbox', { name: 'seu nome' })).toHaveValue('Dona do QR')
    // o leitor (.wasm) é servido pela própria web
    expect(external).toEqual([])
  } finally {
    await browser.close()
  }
})

test('sem permissão de câmera, abre o campo de código', async ({ page }) => {
  await page.addInitScript(() => {
    if (!navigator.mediaDevices) return
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('negada', 'NotAllowedError'))
  })
  await openSettings(page)
  await page.getByRole('link', { name: 'Sair' }).click()
  await page.getByRole('button', { name: 'Sair deste aparelho' }).click()
  await page.getByRole('button', { name: 'Entrar com crachá' }).click()
  await page.getByRole('button', { name: 'Usar câmera' }).click()
  await expect(page.getByRole('textbox', { name: 'Código do cartão' })).toBeVisible()
  await expect(page.getByText('Sem acesso à câmera. Digite o código do cartão.')).toBeVisible()
})
