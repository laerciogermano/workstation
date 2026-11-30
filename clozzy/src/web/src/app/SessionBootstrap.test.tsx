import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderApp } from '@/test/render'
import { problem, server, sessionResponse } from '@/test/server'

const home = () => screen.findByRole('heading', { name: 'Random Call' })

test('F01: conta nova vê a entrada, sem botão, e um toque adianta', async () => {
  server.use(http.post('*/v1/sessions', () => HttpResponse.json(sessionResponse({ created: true }))))
  renderApp()

  expect(await screen.findByRole('heading', { name: 'Você já está dentro.' })).toBeTruthy()
  expect(screen.getByText('Sua conta nasce neste aparelho, sem cadastro.')).toBeTruthy()
  expect(screen.getByText('Abrindo o Clozzy…')).toBeTruthy()
  expect(screen.queryByRole('button')).toBeNull()

  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  expect(screen.queryByRole('heading', { name: 'Random Call' })).toBeNull()
  fireEvent.click(screen.getByText('Abrindo o Clozzy…'))
  expect(await home()).toBeTruthy()
})

test('F01: Enter também adianta', async () => {
  server.use(http.post('*/v1/sessions', () => HttpResponse.json(sessionResponse({ created: true }))))
  renderApp()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  fireEvent.keyDown(window, { key: 'Enter' })
  expect(await home()).toBeTruthy()
})

test('F01: conta nova segue sozinha depois de 1,8 s', async () => {
  server.use(http.post('*/v1/sessions', () => HttpResponse.json(sessionResponse({ created: true }))))
  const started = Date.now()
  renderApp()
  expect(await screen.findByRole('heading', { name: 'Random Call' }, { timeout: 4000 })).toBeTruthy()
  expect(Date.now() - started).toBeGreaterThanOrEqual(1700)
})

test('F01: conta existente segue direto', async () => {
  renderApp()
  expect(await screen.findByRole('heading', { name: 'Random Call' }, { timeout: 1000 })).toBeTruthy()
})

test('F01: falha de rede fica na entrada, com tentar de novo', async () => {
  server.use(http.post('*/v1/sessions', () => HttpResponse.error(), { once: true }))
  renderApp()
  expect((await screen.findByRole('alert')).textContent).toContain('Sem conexão')
  expect(screen.queryByText('Você saiu deste aparelho.')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'tentar de novo' }))
  expect(await home()).toBeTruthy()
})

test('quem saiu vê Entrar e Entrar com crachá, em qualquer endereço', async () => {
  localStorage.setItem('clozzy.signedOut', '1')
  const { router } = renderApp('/conta/tema')
  expect(await screen.findByRole('button', { name: 'Entrar com crachá' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/')
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await home()).toBeTruthy()
  expect(localStorage.getItem('clozzy.signedOut')).toBeNull()
})

test('sair em outra aba fecha a sessão nesta; entrar lá abre aqui', async () => {
  renderApp('/conta')
  await screen.findByRole('heading', { name: 'Configurações' })

  localStorage.setItem('clozzy.signedOut', '1')
  fireEvent(window, new StorageEvent('storage', { key: 'clozzy.signedOut' }))
  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy()

  localStorage.removeItem('clozzy.signedOut')
  fireEvent(window, new StorageEvent('storage', { key: 'clozzy.signedOut' }))
  expect(await home()).toBeTruthy()
})

const deactivatedUnlessReactivating = (seen: unknown[]) =>
  http.post('*/v1/sessions', async ({ request }) => {
    const body = (await request.json()) as { reactivate?: boolean }
    seen.push(body.reactivate)
    return body.reactivate ? HttpResponse.json(sessionResponse()) : problem(403, 'account_deactivated')
  })

test('conta desativada: pergunta e reativa', async () => {
  const seen: unknown[] = []
  server.use(deactivatedUnlessReactivating(seen))
  renderApp()

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByRole('heading', { name: 'Reativar conta?' })).toBeTruthy()
  fireEvent.click(within(dialog).getByRole('button', { name: 'reativar' }))

  expect(await home()).toBeTruthy()
  expect(seen).toEqual([false, true])
})

test('conta desativada: cancelar deixa a pessoa fora', async () => {
  server.use(deactivatedUnlessReactivating([]))
  renderApp()
  fireEvent.click(await screen.findByRole('button', { name: 'cancelar' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(localStorage.getItem('clozzy.signedOut')).toBe('1')
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy()
})

test('desativada no meio da sessão: volta à entrada com reativar (D11)', async () => {
  let opened = 0
  server.use(
    http.post('*/v1/sessions', () =>
      ++opened === 1 ? HttpResponse.json(sessionResponse()) : problem(403, 'account_deactivated'),
    ),
    http.get('*/v1/me', () => problem(401, 'unauthorized')),
  )
  renderApp('/conta')
  expect(await screen.findByRole('heading', { name: 'Reativar conta?' })).toBeTruthy()
})
