import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, test } from 'vitest'
import { createQueryClient, sessionKey } from '@/app/queryClient'
import { tokenStore } from '@/shared/auth/stores'
import { sessionResponse, server } from '@/test/server'
import { AccountLifecycleScreen } from './AccountLifecycleScreen'

test('sair limpa a sessão só após 204', async () => {
  server.use(http.delete('http://api.test/v1/sessions/current', () => new HttpResponse(null, { status: 204 })))
  const queryClient = createQueryClient()
  const session = sessionResponse()
  tokenStore.set(session.accessToken)
  queryClient.setQueryData(sessionKey, session)
  const router = createMemoryRouter(
    [
      { path: '/conta/sair', element: <AccountLifecycleScreen /> },
      { path: '/conta', element: <p>hub</p> },
    ],
    { initialEntries: ['/conta/sair'] },
  )
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  fireEvent.click(screen.getByRole('button', { name: 'sair deste aparelho' }))
  fireEvent.click(await screen.findByRole('button', { name: 'sair' }))
  await waitFor(() => expect(queryClient.getQueryData(sessionKey)).toBeNull())
  expect(localStorage.getItem('clozzy.signedOut')).toBe('1')
  expect(sessionStorage.getItem('clozzy.token')).toBeNull()
})
