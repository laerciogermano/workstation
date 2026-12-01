import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderApp } from '@/test/render'
import { account, problem, server } from '@/test/server'

const field = () => screen.findByRole('textbox', { name: 'seu nome' }) as Promise<HTMLInputElement>

const recordNames = (seen: unknown[]) =>
  http.patch('*/v1/me', async ({ request }) => {
    const body = (await request.json()) as { displayName: string | null }
    seen.push(body)
    return HttpResponse.json({ ...account, displayName: body.displayName })
  })

test('F02: cartão sem @ e lista na ordem', async () => {
  renderApp('/conta')
  const input = await field()
  expect(input.placeholder).toBe('Sem nome')
  expect(input.maxLength).toBe(30)
  expect(screen.queryByText(/@/)).toBeNull()
  const rows = screen
    .getAllByRole('link')
    .map((link) => link.getAttribute('aria-label'))
    .filter((label) => label && label !== 'voltar' && !['Início', 'Configurações'].includes(label))
  expect(rows).toEqual([
    'Alterar nome',
    'Foto de perfil',
    'Tema',
    'Cartão de autenticação',
    'Denunciados',
    'Sair',
  ])
})

test('F02: o nome salva ao sair do campo, aparado', async () => {
  const seen: unknown[] = []
  server.use(recordNames(seen))
  renderApp('/conta')
  const input = await field()
  fireEvent.change(input, { target: { value: '  Lara ' } })
  fireEvent.blur(input)
  await waitFor(() => expect(input.value).toBe('Lara'))
  expect(seen).toEqual([{ displayName: 'Lara' }])
})

test('F02: sem mudança, não chama a API; vazio vira null', async () => {
  const seen: unknown[] = []
  server.use(
    http.get('*/v1/me', () => HttpResponse.json({ ...account, displayName: 'Lara' })),
    recordNames(seen),
  )
  renderApp('/conta')
  const input = await field()
  await waitFor(() => expect(input.value).toBe('Lara'))
  fireEvent.change(input, { target: { value: 'Lara ' } })
  fireEvent.blur(input)
  expect(input.value).toBe('Lara')
  fireEvent.change(input, { target: { value: '' } })
  fireEvent.blur(input)
  await waitFor(() => expect(seen).toEqual([{ displayName: null }]))
})

test('F02: erro ao carregar oferece tentar de novo', async () => {
  server.use(http.get('*/v1/me', () => problem(404, 'not_found'), { once: true }))
  renderApp('/conta')
  fireEvent.click(await screen.findByRole('button', { name: 'tentar de novo' }))
  expect(await field()).toBeTruthy()
})
