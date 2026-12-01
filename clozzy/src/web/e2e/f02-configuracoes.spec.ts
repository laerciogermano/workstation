import { expect, heading, openSettings, PHONE, test } from './support/app'

const menu = 'principal'

test('Cenário: abrir as Configurações, com a conta sem nome', async ({ page }) => {
  await openSettings(page)
  await expect(page.getByRole('textbox', { name: 'seu nome' })).toHaveAttribute('placeholder', 'Sem nome')
  await expect(page.getByRole('main')).not.toContainText('@')
  for (const row of ['Alterar nome', 'Foto de perfil', 'Tema', 'Cartão de autenticação', 'Denunciados', 'Sair']) {
    await expect(page.getByRole('main').getByRole('link', { name: row })).toBeVisible()
  }
})

test('Cenário: editar o nome no cartão', async ({ page }) => {
  await openSettings(page)
  const name = page.getByRole('textbox', { name: 'seu nome' })
  await name.fill('Lara')
  const saved = page.waitForResponse((response) => response.request().method() === 'PATCH')
  await name.press('Enter')
  await saved
  await page.reload()
  await expect(name).toHaveValue('Lara')
})

test('Cenário: trocar a foto pelo cartão', async ({ page }) => {
  await openSettings(page)
  await page.getByRole('button', { name: 'trocar foto' }).click()
  await expect(heading(page, 'Foto de perfil')).toBeVisible()
})

test('Cenário: voltar no celular, sem menu', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openSettings(page)
  await expect(page.getByRole('navigation', { name: menu })).toBeHidden()
  await page.getByRole('link', { name: 'voltar' }).click()
  await expect(heading(page, 'Random Call')).toBeVisible()
})

test('Cenário: menu no computador, no Random Call e nas Configurações', async ({ page }) => {
  await openSettings(page)
  const rail = page.getByRole('navigation', { name: menu })
  await expect(rail.getByRole('link')).toHaveText(['Random Call', 'Configurações'])
  await expect(page.getByRole('link', { name: 'voltar' })).toHaveCount(0)
  await page.getByRole('main').getByRole('link', { name: 'Tema' }).click()
  await expect(rail).toHaveCount(0)
})
