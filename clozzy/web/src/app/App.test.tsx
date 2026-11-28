import { fireEvent, render, screen } from '@testing-library/react'
import { http } from 'msw'
import { createMemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { endLocalSession } from '@/shared/auth/session'
import { errorResponse, server } from '@/test/server'
import { App } from './App'
import { createQueryClient } from './queryClient'
import { routes } from './routes'

const renderApp = (path = '/') =>
  render(<App queryClient={createQueryClient()} router={createMemoryRouter(routes, { initialEntries: [path] })} />)

test('abre a sessão e mostra o hub Conta', async () => {
  renderApp()
  expect(await screen.findByRole('heading', { name: 'Conta' })).toBeTruthy()
})

test('quem saiu só volta ao tocar em entrar', async () => {
  endLocalSession()
  renderApp('/conta')
  fireEvent.click(await screen.findByRole('button', { name: 'entrar' }))
  expect(await screen.findByRole('heading', { name: 'Conta' })).toBeTruthy()
})

test('sair em outra aba fecha a sessão nesta', async () => {
  renderApp('/conta')
  await screen.findByRole('heading', { name: 'Conta' })

  // simula a outra aba: grava o flag e dispara o evento que o navegador mandaria
  localStorage.setItem('clozzy.signedOut', '1')
  fireEvent(window, new StorageEvent('storage', { key: 'clozzy.signedOut' }))

  expect(await screen.findByRole('button', { name: 'entrar' })).toBeTruthy()
  expect(sessionStorage.getItem('clozzy.token')).toBeNull()
})

test('mostra a mensagem pelo error.code', async () => {
  server.use(http.post('http://api.test/v1/sessions', () => errorResponse(403, 'account_deactivated')))
  renderApp()
  expect((await screen.findByRole('alert')).textContent).toBe('Sua conta está desativada.')
})
