import { enter, expect, heading, test } from './support/app'

test('Cenário: entrar sem cadastro', async ({ page }) => {
  await page.goto('/')
  await expect(heading(page, 'Você já está dentro.')).toBeVisible()
  await expect(page.getByText('Sua conta nasce neste aparelho, sem cadastro.')).toBeVisible()
  await expect(page.getByText('Abrindo o Clozzy…')).toBeVisible()
  await expect(heading(page, 'Random Call')).toBeVisible()
})

test('Cenário: adiantar a entrada', async ({ page }) => {
  // sem o relógio andar, só o toque pode levar adiante
  await page.clock.install()
  const opened = page.waitForResponse('**/v1/sessions')
  await page.goto('/')
  await opened
  await page.getByText('Abrindo o Clozzy…').click()
  await expect(heading(page, 'Random Call')).toBeVisible()
})

test('o aparelho volta à mesma conta e guarda só o token do aparelho', async ({ page, context }) => {
  const first = page.waitForResponse('**/v1/sessions')
  await enter(page)
  const created = (await (await first).json()) as { account: { id: string }; created: boolean }

  const second = page.waitForResponse('**/v1/sessions')
  await page.reload()
  const again = (await (await second).json()) as typeof created

  expect(created.created).toBe(true)
  expect(again).toMatchObject({ created: false, account: { id: created.account.id } })
  expect(await context.cookies()).toEqual([])
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['clozzy.deviceToken'])
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
})

test('duas abas no primeiro acesso criam uma conta só', async ({ context }) => {
  const ids: string[] = []
  context.on('response', async (response) => {
    if (!response.url().endsWith('/v1/sessions')) return
    ids.push(((await response.json()) as { account: { id: string } }).account.id)
  })
  const pages = await Promise.all([context.newPage(), context.newPage()])
  await Promise.all(pages.map((page) => enter(page)))
  await expect.poll(() => ids.length).toBe(2)
  expect(new Set(ids).size).toBe(1)
})
