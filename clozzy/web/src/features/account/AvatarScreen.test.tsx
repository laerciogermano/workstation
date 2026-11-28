import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, test } from 'vitest'
import { createQueryClient, sessionKey } from '@/app/queryClient'
import { tokenStore } from '@/shared/auth/stores'
import { errorResponse, server, sessionResponse } from '@/test/server'
import { AvatarScreen } from './AvatarScreen'

const account = sessionResponse().account

function readyClient() {
  const queryClient = createQueryClient()
  const session = sessionResponse()
  tokenStore.set(session.accessToken)
  queryClient.setQueryData(sessionKey, session)
  return queryClient
}

test('salva foto e atualiza cache', async () => {
  const updated = { ...account, avatar: { id: 'm1', url: 'http://cdn.test/a.webp' } }
  server.use(
    http.get('http://api.test/v1/me', () => HttpResponse.json(account)),
    http.post('http://api.test/v1/me/avatar', () => HttpResponse.json(updated)),
  )
  const queryClient = readyClient()
  const router = createMemoryRouter([{ path: '/conta/foto', element: <AvatarScreen /> }], { initialEntries: ['/conta/foto'] })
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  await screen.findByRole('button', { name: 'galeria' })
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement
  const file = new File([new Uint8Array([1, 2, 3])], 'a.jpg', { type: 'image/jpeg' })
  fireEvent.change(input, { target: { files: [file] } })
  fireEvent.click(screen.getByRole('button', { name: 'salvar foto' }))
  await waitFor(() => expect(queryClient.getQueryData(['me'])).toEqual(updated))
})

test('mantém arquivo quando a API recusa', async () => {
  server.use(
    http.get('http://api.test/v1/me', () => HttpResponse.json(account)),
    http.post('http://api.test/v1/me/avatar', () => errorResponse(413, 'payload_too_large')),
  )
  const queryClient = readyClient()
  const router = createMemoryRouter([{ path: '/conta/foto', element: <AvatarScreen /> }], { initialEntries: ['/conta/foto'] })
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  await screen.findByRole('button', { name: 'galeria' })
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement
  const file = new File([new Uint8Array([1])], 'a.jpg', { type: 'image/jpeg' })
  fireEvent.change(input, { target: { files: [file] } })
  fireEvent.click(screen.getByRole('button', { name: 'salvar foto' }))
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'salvar foto' })).toBeTruthy()
})
