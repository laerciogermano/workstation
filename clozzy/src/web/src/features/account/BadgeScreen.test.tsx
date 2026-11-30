import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test, vi } from 'vitest'
import { problem, server } from '@/test/server'
import { renderApp } from '@/test/render'
import { renderBadge } from './badge'

// o jsdom não desenha em canvas: o PNG real é conferido no e2e
vi.mock('./badge', () => ({ renderBadge: vi.fn(() => Promise.resolve(new Blob(['png']))) }))

const code = '7K3M-9QXT-2HFD-W8NB'

test('F06: mostra o cartão, gera o PNG ao abrir e o toque só baixa', async () => {
  server.use(http.get('*/v1/me/badge', () => HttpResponse.json({ code })))
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  URL.createObjectURL = vi.fn(() => 'blob:cartao')
  URL.revokeObjectURL = vi.fn()
  const { queryClient, router } = renderApp('/conta/cracha')

  expect(await screen.findByRole('heading', { name: '@voce' })).toBeTruthy()
  expect(screen.getByText('conta ativa · a1b2c3d4')).toBeTruthy()
  expect(screen.getByText('mostre para entrar com sua conta')).toBeTruthy()
  expect(screen.getByRole('img', { name: 'QR code do cartão' })).toBeTruthy()
  const download = screen.getByRole<HTMLButtonElement>('button', { name: 'Baixar cartão' })
  await waitFor(() => expect(download.disabled).toBe(false))
  expect(renderBadge).toHaveBeenCalledOnce()

  fireEvent.click(download)
  expect(click).toHaveBeenCalledOnce()
  expect(screen.getByText('Cartão salvo nas fotos')).toBeTruthy()
  expect(renderBadge).toHaveBeenCalledOnce()

  // o código não fica em cache depois da tela
  await router.navigate('/conta')
  await waitFor(() => expect(queryClient.getQueryCache().findAll({ queryKey: ['badge'] })).toEqual([]))
})

test('F06: erro com tentar de novo', async () => {
  server.use(http.get('*/v1/me/badge', () => problem(429, 'rate_limited')))
  renderApp('/conta/cracha')
  expect((await screen.findByRole('alert')).textContent).toContain('Muitas tentativas')
  expect(screen.queryByRole('button', { name: 'Baixar cartão' })).toBeNull()
})
