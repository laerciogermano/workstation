import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { LikeButton } from './LikeButton'

describe('LikeButton', () => {
  test('no celular, só o ícone com nome acessível', () => {
    const onLike = vi.fn()
    render(<LikeButton variant="column" isLiked={false} onLike={onLike} />)
    const button = screen.getByRole('button', { name: 'curtir' })
    expect(button.textContent).toBe('')
    fireEvent.click(button)
    expect(onLike).toHaveBeenCalledTimes(1)
  })

  test('no computador, com texto; curtido fica marcado', () => {
    render(<LikeButton variant="bar" isLiked onLike={() => {}} />)
    expect(screen.getByRole('button', { name: 'Curtir' }).getAttribute('aria-pressed')).toBe('true')
  })
})
