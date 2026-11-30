import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test'

export const PHONE = { width: 390, height: 844 }

/** Falha o cenário se a página acusar erro de CSP ou exceção. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (message) => {
      if (/content.security.policy/i.test(message.text())) problems.push(message.text())
    })
    await use(page)
    expect(problems).toEqual([])
  },
})

export { expect }

export const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })

/** Primeira entrada deste aparelho até a tela de entrada (Random Call). */
export async function enter(page: Page) {
  await page.goto('/')
  await expect(heading(page, 'Random Call')).toBeVisible()
}

/** Do Random Call às Configurações: pelo menu no computador, pelos controles no celular. */
export async function goToSettings(page: Page) {
  const rail = page.getByRole('navigation', { name: 'principal' })
  await expect(heading(page, 'Random Call')).toBeVisible()
  if (await rail.isVisible()) {
    await rail.getByRole('link', { name: 'Configurações' }).click()
  } else {
    // celular: os controles ficam atrás da caixa de permissão
    await page.getByRole('button', { name: 'Agora não' }).click()
    await page.getByRole('button', { name: 'configurações', exact: true }).click()
  }
  await expect(page.getByRole('textbox', { name: 'seu nome' })).toBeVisible()
}

export async function openSettings(page: Page) {
  await enter(page)
  await goToSettings(page)
}

export async function openFromSettings(page: Page, row: string) {
  await openSettings(page)
  await page.getByRole('link', { name: row }).click()
}

export async function signOut(page: Page) {
  await openFromSettings(page, 'Sair')
  await page.getByRole('button', { name: 'Sair deste aparelho' }).click()
  await expect(page.getByRole('button', { name: 'Entrar com crachá' })).toBeVisible()
}

/** Outra conta, criada direto na API, com o código do crachá. */
export async function createAccount(request: APIRequestContext, displayName: string) {
  const opened = await request.post('/v1/sessions', { data: {} })
  const { accessToken, account } = (await opened.json()) as { accessToken: string; account: { id: string } }
  const headers = { Authorization: `Bearer ${accessToken}` }
  await request.patch('/v1/me', { headers, data: { displayName } })
  const badge = await request.get('/v1/me/badge', { headers })
  const { code } = (await badge.json()) as { code: string }
  return { id: account.id, code, headers }
}

export async function expectAccessible(page: Page) {
  // espera a animação do aviso: o contraste é medido com ele opaco
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || !a.effect || a.effect.getTiming().iterations === Infinity))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
}
