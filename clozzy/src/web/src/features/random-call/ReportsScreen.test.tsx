import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import type { ReportItem } from '@/shared/api/types'
import { renderApp } from '@/test/render'
import { noContent, problem, server } from '@/test/server'

const item: ReportItem = {
  id: 'denuncia-1',
  createdAt: '2026-12-01T15:30:00.000Z',
  displayName: 'Bia',
  photoUrl: 'https://armazenamento/foto.webp',
}

const list = (...answers: ReportItem[][]) => {
  let calls = 0
  server.use(
    http.get('*/v1/random-call/reports', () => HttpResponse.json(answers[Math.min(calls++, answers.length - 1)])),
  )
}

describe('RN-20 · Denunciados', () => {
  test('mostra foto, nome e data', async () => {
    list([item, { ...item, id: 'denuncia-2', displayName: null, photoUrl: null }])
    renderApp('/conta/denunciados')
    const rows = within(await screen.findByRole('list', { name: 'pessoas denunciadas' })).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(screen.getByRole('img', { name: 'foto da denúncia de Bia' }).getAttribute('src')).toBe(item.photoUrl)
    expect(rows[1]?.textContent).toContain('Sem nome')
    expect(rows[1]?.textContent).toContain('sem foto')
    expect(rows[0]?.querySelector('time')?.getAttribute('datetime')).toBe(item.createdAt)
  })

  test('sem denúncias, diz que a lista está vazia', async () => {
    list([])
    renderApp('/conta/denunciados')
    expect(await screen.findByText('ninguém por aqui')).toBeTruthy()
  })

  test('remover pede confirmação, apaga e atualiza a lista', async () => {
    list([item], [])
    const removed: string[] = []
    server.use(
      http.delete('*/v1/random-call/reports/:id', ({ params }) => {
        removed.push(String(params.id))
        return noContent()
      }),
    )
    renderApp('/conta/denunciados')
    fireEvent.click(await screen.findByRole('button', { name: 'remover' }))
    const dialog = screen.getByRole('dialog')
    expect(removed).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: 'remover' }))
    expect(await screen.findByText('Denúncia removida')).toBeTruthy()
    expect(removed).toEqual(['denuncia-1'])
    await waitFor(() => expect(screen.getByText('ninguém por aqui')).toBeTruthy())
  })

  test('falha ao remover mantém a confirmação aberta', async () => {
    list([item])
    server.use(http.delete('*/v1/random-call/reports/:id', () => problem(500, 'internal_error')))
    renderApp('/conta/denunciados')
    fireEvent.click(await screen.findByRole('button', { name: 'remover' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'remover' }))
    expect((await within(dialog).findByRole('alert')).textContent).toContain('Não deu para remover')
  })
})
