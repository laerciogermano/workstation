import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { AvatarEditor } from './AvatarEditor'

test('recusa tipo inválido e arquivo grande', () => {
  const onInvalid = vi.fn()
  const onValueChange = vi.fn()
  const { container } = render(
    <AvatarEditor currentUrl={null} value={null} onValueChange={onValueChange} onInvalid={onInvalid} />,
  )
  const input = container.querySelector('input[type="file"]') as HTMLInputElement
  const bad = new File(['x'], 'a.gif', { type: 'image/gif' })
  fireEvent.change(input, { target: { files: [bad] } })
  expect(onInvalid).toHaveBeenCalledWith('unsupported_media_type')

  const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'a.jpg', { type: 'image/jpeg' })
  fireEvent.change(input, { target: { files: [big] } })
  expect(onInvalid).toHaveBeenCalledWith('payload_too_large')
  expect(onValueChange).not.toHaveBeenCalled()
  expect(screen.getByRole('img', { name: 'foto de perfil' })).toBeTruthy()
})
