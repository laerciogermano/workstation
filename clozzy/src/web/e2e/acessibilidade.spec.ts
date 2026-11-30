import { expect, expectAccessible, heading, openSettings, PHONE, test } from './support/app'

for (const theme of ['preto', 'branco-preto'] as const) {
  for (const [device, viewport] of [['celular', PHONE], ['computador', { width: 1280, height: 800 }]] as const) {
    test(`WCAG 2.2 AA · ${theme} · ${device}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'o axe lê o mesmo DOM nos três')
      await page.setViewportSize(viewport)
      await page.addInitScript((value) => localStorage.setItem('clozzy.tema', value), theme)
      await page.goto('/')
      await expectAccessible(page)
      await openSettings(page)
      await expectAccessible(page)

      for (const row of ['Alterar nome', 'Foto de perfil', 'Tema', 'Cartão de autenticação', 'Sair']) {
        await page.goto('/conta')
        await page.getByRole('main').getByRole('link', { name: row }).click()
        await expect(heading(page, row)).toBeVisible()
        if (row === 'Cartão de autenticação') await expect(heading(page, '@voce')).toBeVisible()
        await expectAccessible(page)
      }

      await page.getByRole('button', { name: 'Excluir conta' }).click()
      await expectAccessible(page)
      await page.getByRole('button', { name: 'cancelar' }).click()
      await page.getByRole('button', { name: 'Sair deste aparelho' }).click()
      await expect(page.getByRole('button', { name: 'Entrar com crachá' })).toBeVisible()
      await expectAccessible(page)
      await page.getByRole('button', { name: 'Entrar com crachá' }).click()
      await page.getByRole('button', { name: 'Digitar código' }).click()
      await expectAccessible(page)
    })
  }
}
