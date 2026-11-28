import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { ConfirmSheet } from './ConfirmSheet'

test('confirma e não fecha enquanto busy', () => {
  const onConfirm = vi.fn()
  const onOpenChange = vi.fn()
  const { rerender } = render(
    <ConfirmSheet
      open
      onOpenChange={onOpenChange}
      title="Sair"
      body="Ao tocar em entrar, você volta para esta mesma conta."
      confirmLabel="sair"
      onConfirm={onConfirm}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'sair' }))
  expect(onConfirm).toHaveBeenCalledOnce()

  rerender(
    <ConfirmSheet
      open
      onOpenChange={onOpenChange}
      title="Sair"
      body="Ao tocar em entrar, você volta para esta mesma conta."
      confirmLabel="sair"
      onConfirm={onConfirm}
      busy
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'cancelar' }))
  expect(onOpenChange).not.toHaveBeenCalled()
})
