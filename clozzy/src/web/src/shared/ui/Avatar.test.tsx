import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Avatar } from './Avatar'

test('placeholder sem src e botão com onPress', () => {
  const onPress = vi.fn()
  render(<Avatar alt="foto" onPress={onPress} />)
  fireEvent.click(screen.getByRole('button', { name: 'foto' }))
  expect(onPress).toHaveBeenCalledOnce()
})

test('imagem com src', () => {
  render(<Avatar alt="foto" src="https://cdn.test/a.webp" />)
  expect(screen.getByRole('img', { name: 'foto' }).getAttribute('src')).toBe('https://cdn.test/a.webp')
})
