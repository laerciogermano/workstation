import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { iconNames } from '@/shared/ui/Icon'
import { Catalog } from './Catalog'

const open = () =>
  render(
    <MemoryRouter>
      <Catalog />
    </MemoryRouter>,
  )

it('mostra as 8 telas do EP01 e todos os ícones', () => {
  open()
  const screens = screen.getByRole('region', { name: 'Telas do EP01' })
  for (const code of ['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08']) {
    expect(within(screens).getAllByText(code).length).toBeGreaterThan(0)
  }
  const icons = screen.getByRole('region', { name: 'Ícones' })
  for (const name of iconNames) expect(within(icons).getByText(name)).toBeTruthy()
})

it('o tema vale na hora e fica salvo', () => {
  open()
  fireEvent.click(screen.getByRole('radio', { name: /Claro/ }))
  expect(document.documentElement.dataset.tema).toBe('claro')
  expect(localStorage.getItem('clozzy.tema')).toBe('claro')
  fireEvent.click(screen.getByRole('radio', { name: /Escuro/ }))
  expect(document.documentElement.dataset.tema).toBe('preto')
})

it('o nome digitado vale nas telas e a ação avisa', () => {
  open()
  fireEvent.change(screen.getByRole('textbox', { name: 'Nome' }), { target: { value: 'Rafa' } })
  expect(screen.getAllByDisplayValue('Rafa')).toHaveLength(3)
  fireEvent.click(screen.getByRole('button', { name: 'Salvar nome' }))
  expect(screen.getByText('Nome atualizado')).toBeTruthy()
})
