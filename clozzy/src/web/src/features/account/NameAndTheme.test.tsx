import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderApp } from '@/test/render'
import { account, problem, server } from '@/test/server'

test('F04: salvar grava, avisa e volta às Configurações', async () => {
  let saved: unknown
  server.use(
    http.patch('*/v1/me', async ({ request }) => {
      saved = await request.json()
      return HttpResponse.json({ ...account, displayName: 'Lara' })
    }),
  )
  const { router } = renderApp('/conta/nome')
  fireEvent.change(await screen.findByRole('textbox', { name: 'Nome' }), { target: { value: ' Lara ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' }))

  expect(await screen.findByText('Nome atualizado')).toBeTruthy()
  expect(await screen.findByRole('heading', { name: 'Configurações' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/conta')
  expect(saved).toEqual({ displayName: 'Lara' })
})

test('F04: erro fica na tela e ligado ao campo', async () => {
  server.use(http.patch('*/v1/me', () => problem(400, 'validation_error')))
  renderApp('/conta/nome')
  const input = await screen.findByRole('textbox', { name: 'Nome' })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' }))
  const alert = await screen.findByRole('alert')
  expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')?.contains(alert)).toBe(true)
})

test('F05: escuro é o padrão; claro vale na hora e fica salvo', async () => {
  renderApp('/conta/tema')
  const dark = await screen.findByRole<HTMLInputElement>('radio', { name: /Escuro/ })
  expect(dark.checked).toBe(true)
  fireEvent.click(screen.getByRole('radio', { name: /Claro/ }))
  expect(document.documentElement.dataset.tema).toBe('branco-preto')
  expect(localStorage.getItem('clozzy.tema')).toBe('branco-preto')
  expect(screen.getByText('Tema aplicado')).toBeTruthy()
  expect(screen.getByText('Vale neste aparelho.')).toBeTruthy()
  fireEvent.click(dark)
  expect(document.documentElement.dataset.tema).toBe('preto')
})
