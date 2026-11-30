import { expect, openFromSettings, test } from './support/app'

test('Cenário: salvar o nome e depois ficar sem nome', async ({ page }) => {
  await openFromSettings(page, 'Alterar nome')
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('  Lara  ')
  await page.getByRole('button', { name: 'Salvar nome' }).click()
  await expect(page.getByText('Nome atualizado')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'seu nome' })).toHaveValue('Lara')

  await page.getByRole('link', { name: 'Alterar nome' }).click()
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('')
  await page.getByRole('button', { name: 'Salvar nome' }).click()
  await expect(page.getByRole('textbox', { name: 'seu nome' })).toHaveValue('')
})

test('Cenário: tema padrão e tema claro, que continua ao abrir de novo', async ({ page }) => {
  await openFromSettings(page, 'Tema')
  await expect(page.getByRole('radio', { name: /Escuro/ })).toBeChecked()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')

  await page.getByRole('radio', { name: /Claro/ }).check()
  await expect(page.getByText('Tema aplicado')).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)')

  // aplicado antes de o app carregar
  await page.route('**/assets/*.js', (route) => route.abort())
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'branco-preto')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff')
})
