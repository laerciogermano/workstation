import type { Page } from '@playwright/test'
import { expect, heading, openFromSettings, test } from './support/app'

async function nameAndLeave(page: Page) {
  await openFromSettings(page, 'Alterar nome')
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Lara')
  await page.getByRole('button', { name: 'Salvar nome' }).click()
  await page.getByRole('link', { name: 'Sair' }).click()
  await expect(heading(page, 'Vai sair deste aparelho?')).toBeVisible()
}

async function expectName(page: Page, name: string) {
  await expect(heading(page, 'Início')).toBeVisible()
  await page.getByRole('button', { name: 'Configurações' }).click()
  await expect(page.getByRole('textbox', { name: 'seu nome' })).toHaveValue(name)
}

const confirm = (page: Page, label: string) => page.getByRole('dialog').getByRole('button', { name: label }).click()

test('Cenário: sair deste aparelho e voltar à mesma conta', async ({ page }) => {
  await nameAndLeave(page)
  await page.getByRole('button', { name: 'Sair deste aparelho' }).click()
  await expect(page.getByText('Você saiu', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expectName(page, 'Lara')
})

test('Cenário: desativar a conta e reativar na próxima entrada', async ({ page }) => {
  await nameAndLeave(page)
  await page.getByRole('button', { name: 'Desativar conta' }).click()
  await confirm(page, 'desativar')
  await expect(page.getByText('Conta desativada', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(heading(page, 'Reativar conta?')).toBeVisible()
  await confirm(page, 'reativar')
  await expectName(page, 'Lara')
})

test('Cenário: excluir a conta e nascer outra', async ({ page }) => {
  await nameAndLeave(page)
  await page.getByRole('button', { name: 'Excluir conta' }).click()
  await confirm(page, 'excluir')
  await expect(page.getByText('Pedido de exclusão enviado')).toBeVisible()

  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expectName(page, '')
})

test('a saída vale em todas as abas abertas', async ({ page, context }) => {
  await openFromSettings(page, 'Sair')
  const other = await context.newPage()
  await other.goto('/conta')
  await expect(other.getByRole('textbox', { name: 'seu nome' })).toBeVisible()

  await page.getByRole('button', { name: 'Sair deste aparelho' }).click()

  await expect(other.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
})
