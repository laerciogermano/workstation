import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderApp } from '@/test/render'
import { account, problem, server } from '@/test/server'

const withPhoto = { ...account, avatar: { id: 'm1', url: 'http://cdn.test/a.webp' } }

async function choosePhoto() {
  const view = renderApp('/conta/foto')
  await screen.findByRole('button', { name: 'Galeria' })
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement
  const file = new File([new Uint8Array([1, 2, 3])], 'a.jpg', { type: 'image/jpeg' })
  fireEvent.change(input, { target: { files: [file] } })
  return view
}

test('F03: só grava com “Salvar foto” e avisa', async () => {
  let uploads = 0
  server.use(
    http.post('*/v1/me/avatar', () => {
      uploads += 1
      return HttpResponse.json(withPhoto)
    }),
  )
  const { queryClient } = await choosePhoto()
  expect(uploads).toBe(0)
  fireEvent.click(screen.getByRole('button', { name: 'Salvar foto' }))
  expect(await screen.findByText('Foto atualizada')).toBeTruthy()
  expect(queryClient.getQueryData(['me'])).toEqual(withPhoto)
})

test('F03: mantém o arquivo quando a API recusa', async () => {
  server.use(http.post('*/v1/me/avatar', () => problem(413, 'payload_too_large')))
  await choosePhoto()
  fireEvent.click(screen.getByRole('button', { name: 'Salvar foto' }))
  expect((await screen.findByRole('alert')).textContent).toContain('A foto passa de 5 MiB.')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Salvar foto' }).disabled).toBe(false)
})

test('F03: remover apaga e avisa', async () => {
  server.use(
    http.get('*/v1/me', () => HttpResponse.json(withPhoto)),
    http.delete('*/v1/me/avatar', () => HttpResponse.json(account)),
  )
  renderApp('/conta/foto')
  fireEvent.click(await screen.findByRole('button', { name: 'Remover foto' }))
  expect(await screen.findByText('Foto removida')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Remover foto' })).toBeNull()
})

test('F03: URL vencida busca a conta uma vez (D15)', async () => {
  let loads = 0
  server.use(
    http.get('*/v1/me', () => {
      loads += 1
      return HttpResponse.json({ ...account, avatar: { id: 'm1', url: 'http://cdn.test/vencida.webp' } })
    }),
  )
  renderApp('/conta/foto')
  const photo = await screen.findByRole('img', { name: 'foto de perfil' })
  fireEvent.error(photo)
  fireEvent.error(photo)
  await screen.findByRole('button', { name: 'Remover foto' })
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(loads).toBe(2)
})
