import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { endLocalSession } from '@/shared/auth/session'
import { errorResponse, server, sessionResponse } from '@/test/server'
import { App } from './App'
import { createQueryClient } from './queryClient'
import { routes } from './routes'

const renderApp = (path = '/') =>
  render(<App queryClient={createQueryClient()} router={createMemoryRouter(routes, { initialEntries: [path] })} />)

test('abre a sessão e mostra o hub Conta', async () => {
  server.use(http.get('http://api.test/v1/me', () => HttpResponse.json(sessionResponse().account)))
  renderApp()
  expect(await screen.findByRole('heading', { name: 'Conta' })).toBeTruthy()
  expect(await screen.findByText('@voce')).toBeTruthy()
})

test('quem saiu só volta ao tocar em entrar', async () => {
  server.use(http.get('http://api.test/v1/me', () => HttpResponse.json(sessionResponse().account)))
  endLocalSession()
  renderApp('/conta')
  fireEvent.click(await screen.findByRole('button', { name: 'entrar' }))
  expect(await screen.findByRole('heading', { name: 'Conta' })).toBeTruthy()
})

test('sair em outra aba fecha a sessão nesta', async () => {
  server.use(http.get('http://api.test/v1/me', () => HttpResponse.json(sessionResponse().account)))
  renderApp('/conta')
  await screen.findByRole('heading', { name: 'Conta' })

  localStorage.setItem('clozzy.signedOut', '1')
  fireEvent(window, new StorageEvent('storage', { key: 'clozzy.signedOut' }))

  expect(await screen.findByRole('button', { name: 'entrar' })).toBeTruthy()
  expect(sessionStorage.getItem('clozzy.token')).toBeNull()
})

test('conta desativada abre sheet de reativar', async () => {
  server.use(http.post('http://api.test/v1/sessions', () => errorResponse(403, 'account_deactivated')))
  renderApp()
  expect(await screen.findByRole('heading', { name: 'Reativar conta?' })).toBeTruthy()
  expect(screen.getByText('Sua conta está desativada. Quer reativar?')).toBeTruthy()
})

test('reativar confirma e entra no hub', async () => {
  let calls = 0
  server.use(
    http.post('http://api.test/v1/sessions', async ({ request }) => {
      calls += 1
      const body = (await request.json()) as { reactivate?: boolean }
      if (!body.reactivate) return errorResponse(403, 'account_deactivated')
      return HttpResponse.json(sessionResponse())
    }),
    http.get('http://api.test/v1/me', () => HttpResponse.json(sessionResponse().account)),
  )
  renderApp()
  await screen.findByRole('heading', { name: 'Reativar conta?' })
  fireEvent.click(screen.getByRole('button', { name: 'reativar' }))
  expect(await screen.findByRole('heading', { name: 'Conta' })).toBeTruthy()
  await waitFor(() => expect(calls).toBe(2))
})
