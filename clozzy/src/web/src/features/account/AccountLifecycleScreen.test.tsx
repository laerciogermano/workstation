import { fireEvent, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderApp } from '@/test/render'
import { noContent, problem, server, sessionResponse } from '@/test/server'

async function openExit() {
  const view = renderApp('/conta/sair')
  await screen.findByRole('heading', { name: 'Vai sair deste aparelho?' })
  return view
}

async function expectSignedOut(message: string, view: Awaited<ReturnType<typeof openExit>>) {
  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy()
  expect(screen.getByText(message)).toBeTruthy()
  expect(view.router.state.location.pathname).toBe('/')
  expect(localStorage.getItem('clozzy.signedOut')).toBe('1')
  expect(view.queryClient.getQueryData(['session'])).toBeNull()
  expect(view.queryClient.getQueryData(['me'])).toBeUndefined()
}

test('F08: textos e ordem dos botões', async () => {
  await openExit()
  expect(screen.getByText('Ao tocar em entrar, você volta para esta mesma conta.')).toBeTruthy()
  const names = screen.getAllByRole('button').map((button) => button.textContent)
  expect(names.filter(Boolean)).toEqual(['Sair deste aparelho', 'Desativar conta', 'Excluir conta'])
})

test('F08: sair age direto e mantém o aparelho', async () => {
  server.use(http.delete('*/v1/sessions/current', noContent))
  const view = await openExit()
  fireEvent.click(screen.getByRole('button', { name: 'Sair deste aparelho' }))
  await expectSignedOut('Você saiu', view)
  expect(localStorage.getItem('clozzy.deviceToken')).toBe('device-1')
})

test('F08: desativar pede confirmação', async () => {
  let calls = 0
  server.use(
    http.post('*/v1/me/deactivate', () => {
      calls += 1
      return noContent()
    }),
  )
  const view = await openExit()
  fireEvent.click(screen.getByRole('button', { name: 'Desativar conta' }))
  expect(calls).toBe(0)
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'desativar' }))
  await expectSignedOut('Conta desativada', view)
  expect(localStorage.getItem('clozzy.deviceToken')).toBe('device-1')
})

test('F08: excluir apaga o token do aparelho; entrar cria outra conta', async () => {
  const bodies: unknown[] = []
  server.use(
    http.post('*/v1/sessions', async ({ request }) => {
      bodies.push(await request.json())
      return HttpResponse.json(sessionResponse())
    }),
    http.delete('*/v1/me', noContent),
  )
  const view = await openExit()
  fireEvent.click(screen.getByRole('button', { name: 'Excluir conta' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'excluir' }))
  await expectSignedOut('Pedido de exclusão enviado', view)
  expect(localStorage.getItem('clozzy.deviceToken')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  await screen.findByRole('heading', { name: 'Random Call' })
  expect(bodies.at(-1)).toEqual({ reactivate: false })
})

test('F08: erro fica na confirmação e ninguém sai', async () => {
  server.use(http.delete('*/v1/me', () => problem(500, 'internal_error')))
  await openExit()
  fireEvent.click(screen.getByRole('button', { name: 'Excluir conta' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'excluir' }))
  expect((await within(dialog).findByRole('alert')).textContent).toContain('Não deu para concluir')
  expect(localStorage.getItem('clozzy.signedOut')).toBeNull()
  fireEvent.click(within(dialog).getByRole('button', { name: 'cancelar' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})
