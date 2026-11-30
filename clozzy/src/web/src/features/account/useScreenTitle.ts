import { useEffect } from 'react'
import { getBrand } from '@/shared/brand/brand'

/** Título da aba e foco no primeiro título da tela. `null` = a tela de dentro cuida. */
export function useScreenTitle(title: string | null) {
  useEffect(() => {
    if (title === null) return
    const { name } = getBrand()
    document.title = title ? `${title} · ${name}` : name
    const heading = document.querySelector('h1, h2')
    if (!(heading instanceof HTMLElement)) return
    heading.tabIndex = -1
    heading.focus()
  }, [title])
}
