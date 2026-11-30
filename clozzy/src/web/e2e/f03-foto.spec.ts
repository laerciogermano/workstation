import { fileURLToPath } from 'node:url'
import { expect, openFromSettings, test } from './support/app'

const photo = fileURLToPath(new URL('../../../docs/prototipo-hifi/img/selfie-sueter.jpg', import.meta.url))

test('Cenário: salvar e remover a foto', async ({ page }) => {
  await openFromSettings(page, 'Foto de perfil')
  await expect(page.getByText('É ela que aparece para quem você puxa assunto.')).toBeVisible()

  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Galeria' }).click()
  await (await chooser).setFiles(photo)
  await page.getByRole('button', { name: 'Salvar foto' }).click()
  await expect(page.getByText('Foto atualizada')).toBeVisible()

  // a foto vem do armazenamento, por URL assinada
  const image = page.getByRole('img', { name: 'foto de perfil' })
  await expect(image).toHaveAttribute('src', /X-Amz-Signature/)
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(512)

  await page.getByRole('button', { name: 'Remover foto' }).click()
  await expect(page.getByText('Foto removida')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remover foto' })).toHaveCount(0)
})
