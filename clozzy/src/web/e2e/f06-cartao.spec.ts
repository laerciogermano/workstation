import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import { expect, heading, openFromSettings, test } from './support/app'

test('Cenário: ver e baixar o cartão', async ({ page }, testInfo) => {
  const badge = page.waitForResponse('**/v1/me/badge')
  await openFromSettings(page, 'Cartão de autenticação')
  const { code } = (await (await badge).json()) as { code: string }

  await expect(heading(page, '@voce')).toBeVisible()
  await expect(page.getByText(/^conta ativa · [0-9a-f]{8}$/)).toBeVisible()
  await expect(page.getByRole('img', { name: 'QR code do cartão' })).toBeVisible()
  await expect(page.getByText('mostre para entrar com sua conta')).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar cartão' }).click()
  await expect(page.getByText('Cartão salvo nas fotos')).toBeVisible()

  const file = testInfo.outputPath('cartao.png')
  await (await download).saveAs(file)
  expect((await download).suggestedFilename()).toBe('cartao-clozzy.png')
  // o QR do PNG contém somente o código
  const wasm = await readFile(fileURLToPath(import.meta.resolve('zxing-wasm/reader/zxing_reader.wasm')))
  prepareZXingModule({ overrides: { wasmBinary: Uint8Array.from(wasm).buffer } })
  const found = await readBarcodes(new Uint8Array(await readFile(file)), { formats: ['QRCode'] })
  expect(found.map((barcode) => barcode.text)).toEqual([code])
})
