import type { Browser } from '@playwright/test'
import { expect, expectAccessible, PHONE, test } from './support/app'
import { control, expectInCall, join, leave, person, stage, type Person } from './support/call'

// um par de cada vez na fila
test.describe.configure({ mode: 'serial' })

const CURITIBA = { latitude: -25.4284, longitude: -49.2733 }
/** metros para o norte */
const north = (meters: number) => ({ ...CURITIBA, latitude: CURITIBA.latitude + meters / 111_195 })

const PERMISSIONS = ['camera', 'microphone', 'geolocation'] as const

/** Já liberada câmera, microfone e localização: abre na fila do mundo todo e troca de modo. */
async function nearbyPerson(browser: Browser, name: string, meters: number, viewport = PHONE): Promise<Person> {
  const permissions = browser.browserType().name() === 'chromium' ? [...PERMISSIONS] : (['geolocation'] as const)
  return person(browser, name, { viewport, permissions: [...permissions], geolocation: north(meters) })
}

async function choose({ page }: Person) {
  const card = page.getByRole('button', { name: 'Continuar' })
  const mode = control(page, 'Pessoas próximas')
  await expect(card.or(mode)).toBeVisible()
  if (await card.isVisible()) await card.click()
  await mode.click()
}

const joins = (who: Person) => who.sent.filter((frame) => frame.includes('queue.join') && frame.includes('nearby'))

test('dois a 800 m se veem em vídeo, com a distância no cabeçalho', async ({ browser }) => {
  const ana = await nearbyPerson(browser, 'Ana Júlia', 0)
  await choose(ana)
  await expect(ana.page.getByText('Procurando alguém por perto…')).toBeVisible()
  await expectAccessible(ana.page)
  const rafa = await nearbyPerson(browser, 'Rafa', 800)
  await choose(rafa)

  await expectInCall(ana.page, 'Rafa', 12_000)
  await expectInCall(rafa.page, 'Ana Júlia', 12_000)
  await expect(ana.page.getByText('800 m')).toBeVisible()
  await expect(rafa.page.getByText('800 m')).toBeVisible()
  await leave(ana, rafa)
})

test('a 40 km, só depois que o raio aumenta', async ({ browser }) => {
  test.setTimeout(60_000)
  const ana = await nearbyPerson(browser, 'Ana Júlia', 0)
  const rafa = await nearbyPerson(browser, 'Rafa', 40_000)
  await choose(ana)
  await choose(rafa)
  await expect.poll(() => joins(rafa).length).toBeGreaterThan(0)
  // espera fixa de propósito: a prova é nada acontecer no primeiro raio
  await ana.page.waitForTimeout(2_000)
  await expect(ana.page.getByText('Procurando alguém por perto…')).toBeVisible()
  await expectInCall(ana.page, 'Rafa', 20_000)
  await expect(ana.page.getByText('40 km')).toBeVisible()
  await leave(ana, rafa)
})

test('sem permissão de localização, mostra como liberar e não entra na fila', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia', {
    setup: (context) =>
      context.addInitScript(() => {
        navigator.geolocation.getCurrentPosition = (_, failure) =>
          failure?.({ code: 1, message: 'negado' } as GeolocationPositionError)
      }),
  })
  await join(ana)
  await control(ana.page, 'Pessoas próximas').click()
  await expect(stage(ana.page).getByRole('alert')).toContainText('Localização bloqueada')
  await expectAccessible(ana.page)
  expect(joins(ana)).toEqual([])
  await control(ana.page, 'Voltar ao Random Call').click()
  await expect(ana.page.getByText('Procurando alguém…')).toBeVisible()
  await leave(ana)
})
