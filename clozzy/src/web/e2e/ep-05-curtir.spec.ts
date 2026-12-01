import { expect, expectAccessible, PHONE, test } from './support/app'
import { control, DESKTOP, leave, pair, say, chat } from './support/call'

// um par de cada vez na fila
test.describe.configure({ mode: 'serial' })

for (const [device, viewport, label] of [
  ['celular', PHONE, 'curtir'],
  ['computador', DESKTOP, 'Curtir'],
] as const) {
  test(`curtida e curtida mútua no ${device}, sem encerrar a chamada`, async ({ browser }) => {
    const { ana, rafa } = await pair(browser, viewport)

    await control(ana.page, label).click()
    await expect(control(ana.page, label)).toHaveAttribute('aria-pressed', 'true')
    await expect(rafa.page.getByText('Ana Júlia curtiu você')).toBeAttached()
    await expect(ana.page.getByText('Vocês se curtiram')).toHaveCount(0)

    // o segundo participante está sempre no computador
    await control(rafa.page, 'Curtir').click()
    await expect(ana.page.getByText('Vocês se curtiram')).toBeVisible()
    await expect(rafa.page.getByText('Vocês se curtiram')).toBeVisible()
    await expectAccessible(ana.page)

    await say(rafa.page, 'segue')
    await expect(chat(ana.page)).toContainText('segue')
    await leave(ana, rafa)
  })
}
