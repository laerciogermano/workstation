import type { BrowserContext, Locator } from '@playwright/test'
import { expect, expectAccessible, heading, PHONE, test } from './support/app'
import {
  chat,
  control,
  DESKTOP,
  expectInCall,
  join,
  leave,
  pair,
  person,
  REPEAT_TIMEOUT,
  say,
  stage,
} from './support/call'

// um par de cada vez na fila
test.describe.configure({ mode: 'serial' })

test('F01: pede câmera e microfone antes de entrar na fila', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia')
  const { page } = ana
  await expect(heading(page, 'libere câmera e microfone')).toBeVisible()
  for (const text of ['precisamos disso para abrir sua prévia e te conectar na chamada', 'Câmera', 'Microfone']) {
    await expect(stage(page).getByText(text, { exact: true })).toBeVisible()
  }
  await expect(page.getByText('as mensagens aparecem aqui depois de liberar')).toBeVisible()
  await expect(control(page, 'Pular')).toHaveCount(0)

  await control(page, 'Agora não').click()
  await expect(page.getByText('Sem liberar, a chamada não começa', { exact: true })).toBeVisible()
  expect(ana.sent.filter((frame) => frame.includes('queue.join'))).toEqual([])
  await leave(ana)
})

test('F01: no celular, a chamada montada atrás da caixa', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia', { viewport: PHONE })
  for (const text of ['Aguardando', 'ninguém ainda', 'você']) {
    await expect(ana.page.getByText(text, { exact: true })).toBeVisible()
  }
  await expect(ana.page.getByLabel('tempo da chamada')).toHaveText('00:00')
  await leave(ana)
})

test('F01: já liberados neste navegador, entra na fila sem a caixa', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'o Playwright só concede câmera e microfone no Chromium')
  const ana = await person(browser, 'Ana Júlia', { permissions: ['camera', 'microphone'] })
  await expect(ana.page.getByRole('heading', { name: 'libere câmera e microfone' })).toHaveCount(0)
  await expect(ana.page.getByText('Procurando alguém…')).toBeVisible()
  await leave(ana)
})

test('F01: câmera negada explica como liberar e não entra na fila', async ({ browser }) => {
  const ana = await person(browser, 'Ana Júlia')
  await ana.page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('negado', 'NotAllowedError'))
  })
  await ana.page.reload()
  await join(ana)
  await expect(ana.page.getByRole('alert')).toContainText('Libere no ícone ao lado do endereço')
  expect(ana.sent.filter((frame) => frame.includes('queue.join'))).toEqual([])
  await leave(ana)
})

test('F02 a F04: dois em vídeo, com a conversa na mesma tela', async ({ browser }) => {
  const { ana, rafa } = await pair(browser)

  for (const name of ['Pular', 'Stop', 'Denunciar']) await expect(control(ana.page, name)).toBeVisible()
  // RN-17: o menu fica oculto; os três traços, no canto esquerdo, o abrem
  const rail = ana.page.getByRole('navigation', { name: 'principal' })
  await expect(rail).toHaveCount(0)
  const toggle = (await control(ana.page, 'abrir menu').boundingBox())!
  const area = (await stage(ana.page).boundingBox())!
  expect([area.x, toggle.x - area.x <= 16, toggle.y - area.y <= 12]).toEqual([0, true, true])
  await control(ana.page, 'abrir menu').click()
  await expect(rail).toBeVisible()
  await expectAccessible(ana.page)
  await ana.page.keyboard.press('Escape')
  await expect(rail).toHaveCount(0)
  // a gaveta fica à esquerda; tocar fora dela fecha
  await control(ana.page, 'abrir menu').click()
  const drawer = (await ana.page.getByRole('dialog', { name: 'menu' }).boundingBox())!
  expect([drawer.x, drawer.width < 300]).toEqual([0, true])
  await ana.page.mouse.click(drawer.width + 200, 300)
  await expect(rail).toHaveCount(0)
  await expect(ana.page.getByText('As mensagens ficam só nesta chamada.')).toBeVisible()
  await expect(control(ana.page, 'você: arraste ou use as setas para mover seu quadro')).toBeVisible()

  await say(rafa.page, 'oi')
  await expect(chat(ana.page).getByText('oi', { exact: true })).toBeVisible()
  await say(ana.page, 'e aí')
  await expect(chat(rafa.page).getByText('e aí', { exact: true })).toBeVisible()
  await expect(ana.page.getByText('A mensagem fica nesta chamada. A ligação continua.')).toBeVisible()
  await expect(ana.page.getByText('O vídeo da ligação não fica salvo na conversa.')).toBeVisible()
  // o texto vai direto de um navegador ao outro
  expect([...ana.sent, ...rafa.sent].filter((frame) => frame.includes('e aí'))).toEqual([])
  await leave(ana, rafa)
})

test('pular troca o par; parar sai da fila e voltar entra de novo', async ({ browser }) => {
  test.setTimeout(90_000)
  const { ana, rafa } = await pair(browser)

  await control(ana.page, 'Pular').click()
  await expect(ana.page.getByText('Nova pessoa na chamada')).toBeVisible()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  // só os dois na fila: o mesmo par volta depois de 10 s
  await expectInCall(ana.page, 'Rafa', REPEAT_TIMEOUT)
  await expectInCall(rafa.page, 'Ana Júlia', REPEAT_TIMEOUT)

  await control(ana.page, 'Stop').click()
  await expect(ana.page.getByText('Você saiu da fila.')).toBeVisible()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  await control(ana.page, 'Voltar').click()
  await expectInCall(rafa.page, 'Ana Júlia', REPEAT_TIMEOUT)
  await leave(ana, rafa)
})

test('denúncia encerra a chamada e os dois não se encontram de novo', async ({ browser }) => {
  test.setTimeout(60_000)
  const { ana, rafa } = await pair(browser)

  await control(ana.page, 'Denunciar').click()
  const dialog = ana.page.getByRole('dialog')
  // RN-15: a foto tirada no toque aparece, com denunciar e cancelar
  await expect
    .poll(() => dialog.getByRole('img', { name: /foto da pessoa/ }).evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  await expect(dialog.getByRole('button', { name: 'cancelar' })).toBeVisible()
  const reported = ana.page.waitForResponse('**/v1/random-call/reports')
  await dialog.getByRole('button', { name: 'denunciar' }).click()
  expect((await reported).status()).toBe(201)
  // o quadro do vídeo remoto vai junto
  expect((await reported).request().headers()['content-type']).toContain('multipart/form-data')
  await expect(ana.page.getByText('Denúncia enviada')).toBeVisible()

  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  // espera fixa de propósito: a prova é nada acontecer depois do prazo de repetição
  await ana.page.waitForTimeout(12_000)
  await expect(ana.page.getByText('Procurando alguém…')).toBeVisible()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  await leave(ana, rafa)
})

test('celular: tela cheia, controles na coluna, menu do + e configurações', async ({ browser }) => {
  const { ana, rafa } = await pair(browser, PHONE)
  const { page } = ana

  await expect(page.getByRole('navigation')).toBeHidden()
  for (const name of ['configurações', 'desligar', 'pular', 'câmera', 'inverter', 'mudo', 'denunciar']) {
    await expect(control(page, name)).toBeVisible()
  }
  await expect(control(page, 'Enviar')).toBeVisible()
  await expect(page.getByRole('button', { name: /áudio|emoji/i })).toHaveCount(0)

  const pip = control(page, 'você: arraste ou use as setas para mover seu quadro')
  const before = await pip.boundingBox()
  await pip.hover()
  await page.mouse.down()
  await page.mouse.move(60, 300, { steps: 5 })
  await page.mouse.up()
  expect((await pip.boundingBox())?.x).toBeLessThan(before?.x ?? 0)

  await control(page, 'Menu').click()
  await control(page, 'Foto').click()
  await expect(page.getByText('A foto continua no épico de fotos do Direct.')).toBeVisible()

  await leave(ana, rafa)
})

test('RN-11: no celular, a Conta cobre a chamada e voltar não entra na fila de novo', async ({ browser }) => {
  const { ana, rafa } = await pair(browser, PHONE)
  const { page } = ana
  const joins = () => ana.sent.filter((frame) => frame.includes('queue.join')).length
  await say(rafa.page, 'antes')
  await expect(chat(page)).toContainText('antes')
  const before = joins()

  await control(page, 'configurações').click()
  await expect(heading(page, 'Configurações')).toBeVisible()
  // o par segue vendo o vídeo e a conversa chega mesmo com a Conta por cima
  await say(rafa.page, 'durante')
  await expectInCall(rafa.page, 'Ana Júlia')
  await expectAccessible(page)

  await page.getByRole('link', { name: 'em chamada · voltar' }).click()
  await expect(chat(page)).toContainText('durante')
  await expectInCall(page, 'Rafa')
  expect(joins()).toBe(before)
  await leave(ana, rafa)
})

test('RN-11: no computador, o menu abre a Conta sem encerrar; Stop depois encerra', async ({ browser }) => {
  const { ana, rafa } = await pair(browser)
  await control(ana.page, 'abrir menu').click()
  await ana.page.getByRole('navigation', { name: 'principal' }).getByRole('link', { name: 'Configurações' }).click()
  await expect(heading(ana.page, 'Configurações')).toBeVisible()
  await expect(ana.page.getByRole('navigation', { name: 'principal' })).toHaveCount(1)
  await expectInCall(rafa.page, 'Ana Júlia')
  await expectAccessible(ana.page)

  await ana.page.getByRole('navigation', { name: 'principal' }).getByRole('link', { name: 'Random Call' }).click()
  await expectInCall(ana.page, 'Rafa')
  await control(ana.page, 'Stop').click()
  await expect(rafa.page.getByText('Procurando alguém…')).toBeVisible()
  await leave(ana, rafa)
})

test('RN-16: a conta fica no canto de cima, acima do seu quadro', async ({ browser }) => {
  for (const viewport of [PHONE, DESKTOP]) {
    const { ana, rafa } = await pair(browser, viewport)
    const area = (await stage(ana.page).boundingBox())!
    const account = (await control(ana.page, 'configurações').boundingBox())!
    const pip = (await control(ana.page, 'você: arraste ou use as setas para mover seu quadro').boundingBox())!
    expect(area.x + area.width - (account.x + account.width)).toBeLessThanOrEqual(16)
    expect(account.y - area.y).toBeLessThanOrEqual(12)
    expect(account.y + account.height).toBeLessThanOrEqual(pip.y)
    // RN-19: o seu quadro é um retrato de celular
    expect(pip.height / pip.width).toBeCloseTo(16 / 9, 1)
    await leave(ana, rafa)
  }
})

test('RN-20: a denúncia aparece em Denunciados; remover libera o par', async ({ browser }) => {
  test.setTimeout(90_000)
  const { ana, rafa } = await pair(browser)
  await control(ana.page, 'Denunciar').click()
  await ana.page.getByRole('dialog').getByRole('button', { name: 'denunciar' }).click()
  await expect(ana.page.getByText('Denúncia enviada')).toBeVisible()

  await control(ana.page, 'configurações').click()
  await ana.page.getByRole('link', { name: 'Denunciados' }).click()
  await expect(heading(ana.page, 'Denunciados')).toBeVisible()
  const photo = ana.page.getByRole('img', { name: 'foto da denúncia de Rafa' })
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await expectAccessible(ana.page)

  await control(ana.page, 'remover').click()
  await ana.page.getByRole('dialog').getByRole('button', { name: 'remover' }).click()
  await expect(ana.page.getByText('ninguém por aqui')).toBeVisible()

  await ana.page.getByRole('link', { name: 'voltar' }).click()
  await ana.page.getByRole('navigation', { name: 'principal' }).getByRole('link', { name: 'Random Call' }).click()
  // a permissão não ficou guardada neste navegador: a caixa volta
  await join(ana)
  await expectInCall(ana.page, 'Rafa', REPEAT_TIMEOUT)
  await leave(ana, rafa)
})

test('RN-12: tocar no seu quadro aumenta e outro toque volta', async ({ browser }) => {
  for (const viewport of [PHONE, DESKTOP]) {
    const { ana, rafa } = await pair(browser, viewport)
    const pip = control(ana.page, 'você: arraste ou use as setas para mover seu quadro')
    const width = async () => (await pip.boundingBox())?.width ?? 0
    const normal = await width()
    await pip.click()
    await expect.poll(width).toBeGreaterThan(normal * 1.5)
    await pip.press('Enter')
    await expect.poll(width).toBe(normal)
    await leave(ana, rafa)
  }
})

test('RN-13: o quadro cresce pelo canto até caber no palco e volta ao original', async ({ browser }) => {
  for (const viewport of [PHONE, DESKTOP]) {
    const { ana, rafa } = await pair(browser, viewport)
    const { page } = ana
    const pip = control(page, 'você: arraste ou use as setas para mover seu quadro')
    const box = async () => (await pip.boundingBox())!
    const normal = await box()
    const drag = async (dx: number, dy: number) => {
      const from = await box()
      await page.mouse.move(from.x + 12, from.y + from.height - 12)
      await page.mouse.down()
      await page.mouse.move(from.x + 12 + dx, from.y + from.height - 12 + dy, { steps: 8 })
      await page.mouse.up()
    }

    await drag(-120, 0)
    await expect.poll(async () => Math.round((await box()).width)).toBe(Math.round(normal.width + 120))
    // a borda direita fica parada e o formato segue 9:16
    const grown = await box()
    expect(Math.round(grown.x + grown.width)).toBe(Math.round(normal.x + normal.width))
    expect(grown.height / grown.width).toBeCloseTo(16 / 9, 1)

    // até o canto de baixo da janela: o Firefox do teste não entrega o mouse fora dela
    const area = (await stage(page).boundingBox())!
    await drag(area.x - grown.x, viewport.height - grown.y - grown.height)
    const full = await box()
    expect(full.width).toBeGreaterThan(grown.width)
    expect(full.x).toBeGreaterThanOrEqual(area.x - 1)
    expect(full.y).toBeGreaterThanOrEqual(area.y - 1)
    expect(full.y + full.height).toBeLessThanOrEqual(area.y + area.height + 1)

    // um toque volta ao original
    await pip.click()
    await expect.poll(async () => Math.round((await box()).width)).toBe(Math.round(normal.width))
    await leave(ana, rafa)
  }
})

test('RN-14: abas no topo, tempo sob o perfil, botões na ordem e com texto branco', async ({ browser }) => {
  const paint = (locator: Locator) =>
    locator.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color])
  const WHITE = 'rgb(255, 255, 255)'
  const RED = 'rgb(224, 22, 27)'
  const GREEN = 'rgb(21, 128, 61)'
  const ORANGE = 'rgb(180, 83, 9)'

  for (const viewport of [PHONE, DESKTOP]) {
    const isPhone = viewport === PHONE
    const { ana, rafa } = await pair(browser, viewport)
    const { page } = ana
    const [report, stop, resume, next] = isPhone
      ? ['denunciar', 'desligar', 'voltar', 'pular']
      : ['Denunciar', 'Stop', 'Voltar', 'Pular']

    const tabs = (await page.getByRole('group', { name: 'quem encontrar' }).boundingBox())!
    const area = (await stage(page).boundingBox())!
    expect(tabs.height).toBeLessThanOrEqual(36)
    expect(tabs.y - area.y).toBeLessThanOrEqual(12)
    expect(Math.abs(tabs.x + tabs.width / 2 - (area.x + area.width / 2))).toBeLessThanOrEqual(1)

    // o perfil fica sobre o vídeo no celular e em cima da conversa no computador
    const profile = (isPhone ? stage(page) : chat(page)).getByText('Rafa', { exact: true }).first()
    const person = (await profile.boundingBox())!
    const clock = (await page.getByLabel('tempo da chamada').boundingBox())!
    expect(clock.y).toBeGreaterThan(person.y + person.height)
    expect(clock.y).toBeGreaterThan(tabs.y + tabs.height)

    const names = await page
      .getByRole('group', { name: 'controles da chamada' })
      .getByRole('button')
      .evaluateAll((all) => all.map((el) => el.getAttribute('aria-label') ?? el.textContent))
    expect(names).toEqual(
      isPhone
        ? ['denunciar', 'inverter', 'câmera', 'mudo', 'curtir', 'desligar', 'pular']
        : ['Denunciar', 'Stop', 'Curtir', 'Pular'],
    )

    expect(await paint(control(page, report))).toEqual([ORANGE, WHITE])
    expect(await paint(control(page, stop))).toEqual([RED, WHITE])
    expect((await paint(control(page, next)))[1]).toBe(WHITE)
    await expect(control(page, stop).locator('[data-icon]')).toHaveAttribute('data-icon', 'phone')
    // desligar e voltar: telefone preenchido
    const glyph = (name: string) => control(page, name).locator('svg')
    await expect(glyph(stop)).not.toHaveCSS('fill', 'none')
    await control(page, stop).click()
    await expect(glyph(resume)).not.toHaveCSS('fill', 'none')
    expect(await paint(control(page, resume))).toEqual([GREEN, WHITE])
    await expect(control(page, resume).locator('[data-icon]')).toHaveAttribute('data-icon', 'phone')
    await leave(ana, rafa)
  }
})

test('RNF-30: no tema Claro a chamada fica preta; as caixas seguem o tema', async ({ browser }) => {
  const BLACK = 'rgb(0, 0, 0)'
  const WHITE = 'rgb(255, 255, 255)'
  const background = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor)
  /** a cor que se vê: a do primeiro ancestral com fundo */
  const seen = (locator: Locator) =>
    locator.evaluate((el) => {
      let node: Element | null = el
      while (node && getComputedStyle(node).backgroundColor === 'rgba(0, 0, 0, 0)') node = node.parentElement
      return node ? getComputedStyle(node).backgroundColor : ''
    })
  const light = (context: BrowserContext) =>
    context.addInitScript(() => localStorage.setItem('clozzy.tema', 'branco-preto'))

  for (const viewport of [PHONE, DESKTOP]) {
    const ana = await person(browser, 'Ana Júlia', { viewport, setup: light })
    const { page } = ana
    expect(await background(page.getByRole('group', { name: 'Libere câmera e microfone' }))).toBe(WHITE)

    const rafa = await person(browser, 'Rafa')
    await join(ana)
    await join(rafa)
    await expectInCall(page, 'Rafa')
    // iOS: o fundo da página e a barra do navegador também ficam pretos
    const bar = page.locator('meta[name="theme-color"]')
    expect(await background(page.locator('html'))).toBe(BLACK)
    expect(await background(page.locator('body'))).toBe(BLACK)
    await expect(bar).toHaveAttribute('content', '#000000')
    expect(await seen(stage(page))).toBe(BLACK)
    expect(await seen(chat(page).getByRole('log'))).toBe(BLACK)
    if (viewport === DESKTOP) {
      await control(page, 'abrir menu').click()
      const menu = page.getByRole('navigation', { name: 'principal' })
      expect(await seen(menu)).toBe(BLACK)
      // o logo é o de fundo escuro
      await expect(menu.locator('img:visible')).toHaveAttribute('src', /logo-escuro/)
      await control(page, 'fechar menu').click()
    }
    await control(page, 'Denunciar').or(control(page, 'denunciar')).first().click()
    expect(await background(page.getByRole('dialog'))).toBe('rgb(242, 242, 242)')
    await page.getByRole('button', { name: 'cancelar' }).click()

    // fora da chamada o tema Claro continua
    await control(page, 'configurações').click()
    await expect(heading(page, 'Configurações')).toBeVisible()
    expect(await seen(heading(page, 'Configurações'))).toBe(WHITE)
    expect(await background(page.locator('body'))).toBe(WHITE)
    await expect(page.locator('meta[name="theme-color"]')).not.toHaveAttribute('content', '#000000')
    await leave(ana, rafa)
  }
})

for (const theme of ['preto', 'branco-preto'] as const) {
  for (const [device, viewport] of [['celular', PHONE], ['computador', DESKTOP]] as const) {
    test(`WCAG 2.2 AA na chamada · ${theme} · ${device}`, async ({ browser, browserName }) => {
      test.skip(browserName !== 'chromium', 'o axe lê o mesmo DOM nos dois')
      const ana = await person(browser, 'Ana Júlia', { viewport })
      await ana.page.evaluate((value) => localStorage.setItem('clozzy.tema', value), theme)
      await ana.page.reload()
      await expect(heading(ana.page, 'libere câmera e microfone')).toBeVisible()
      await expectAccessible(ana.page)

      const rafa = await person(browser, 'Rafa')
      await join(ana)
      await join(rafa)
      await expectInCall(ana.page, 'Rafa')
      await say(rafa.page, 'oi')
      await expect(ana.page.getByRole('log', { name: 'mensagens' })).toContainText('oi')
      await expectAccessible(ana.page)

      await control(ana.page, device === 'celular' ? 'desligar' : 'Stop').click()
      await expectAccessible(ana.page)
      await leave(ana, rafa)
    })
  }
}
