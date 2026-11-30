import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, expect, test, vi } from 'vitest'
import { renderApp } from '@/test/render'
import { problem, server, sessionResponse } from '@/test/server'

afterEach(() => vi.unstubAllGlobals())

async function openSignedOut() {
  localStorage.setItem('clozzy.signedOut', '1')
  const view = renderApp()
  fireEvent.click(await screen.findByRole('button', { name: 'Entrar com crachá' }))
  await screen.findByRole('heading', { name: 'Entrar com crachá' })
  return view
}

async function typeCode(value: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Digitar código' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Código do cartão' }), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

test('F07: abre parada, com os textos e as duas opções', async () => {
  await openSignedOut()
  expect(screen.getByText('aponte para o QR do crachá')).toBeTruthy()
  expect(screen.getByText('a sessão fica vinculada ao uuid desta conta')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Usar câmera' })).toBeTruthy()
  expect(screen.queryByLabelText('câmera do crachá')).toBeNull()
})

test('F07: o código abre a conta do crachá', async () => {
  let sent: unknown
  server.use(
    http.post('*/v1/sessions/badge', async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json(sessionResponse({ deviceToken: 'device-do-cracha' }))
    }),
  )
  localStorage.setItem('clozzy.deviceToken', 'anterior')
  await openSignedOut()
  await typeCode('7k3m9qxt2hfdw8nb')

  expect(await screen.findByRole('heading', { name: 'Random Call' })).toBeTruthy()
  expect(sent).toEqual({ code: '7k3m9qxt2hfdw8nb', reactivate: false, deviceToken: 'anterior' })
  expect(localStorage.getItem('clozzy.deviceToken')).toBe('device-do-cracha')
  expect(localStorage.getItem('clozzy.signedOut')).toBeNull()
})

test('F07: código inválido mostra o erro e a pessoa segue fora', async () => {
  server.use(http.post('*/v1/sessions/badge', () => problem(400, 'invalid_badge_code')))
  await openSignedOut()
  await typeCode('0000')
  expect((await screen.findByRole('alert')).textContent).toContain('Código inválido')
  expect(localStorage.getItem('clozzy.signedOut')).toBe('1')
})

test('F07: conta desativada pergunta se reativa', async () => {
  const seen: unknown[] = []
  server.use(
    http.post('*/v1/sessions/badge', async ({ request }) => {
      const { reactivate } = (await request.json()) as { reactivate: boolean }
      seen.push(reactivate)
      return reactivate ? HttpResponse.json(sessionResponse()) : problem(403, 'account_deactivated')
    }),
  )
  await openSignedOut()
  await typeCode('ABCD')
  fireEvent.click(await screen.findByRole('button', { name: 'reativar' }))
  expect(await screen.findByRole('heading', { name: 'Random Call' })).toBeTruthy()
  expect(seen).toEqual([false, true])
})

test('F07: cancelar a reativação não muda a tela de quem saiu', async () => {
  server.use(http.post('*/v1/sessions/badge', () => problem(403, 'account_deactivated')))
  const { router } = await openSignedOut()
  await typeCode('ABCD')
  fireEvent.click(await screen.findByRole('button', { name: 'cancelar' }))
  await router.navigate('/')
  expect(await screen.findByRole('button', { name: 'Entrar com crachá' })).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('F07: sem câmera, abre o campo de código', async () => {
  vi.stubGlobal('navigator', {
    ...navigator,
    mediaDevices: { getUserMedia: () => Promise.reject(new DOMException('negada', 'NotAllowedError')) },
  })
  await openSignedOut()
  fireEvent.click(screen.getByRole('button', { name: 'Usar câmera' }))
  expect(await screen.findByRole('textbox', { name: 'Código do cartão' })).toBeTruthy()
  expect(screen.getByText('Sem acesso à câmera. Digite o código do cartão.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Usar câmera' })).toBeNull()
})

test('F07: quem não saiu volta à tela inicial', async () => {
  const { router } = renderApp('/entrar/cracha')
  await waitFor(() => expect(router.state.location.pathname).toBe('/'))
})
