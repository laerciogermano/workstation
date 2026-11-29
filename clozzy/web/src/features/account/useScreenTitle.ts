import { useEffect } from 'react'
import { getBrand } from '@/shared/brand/brand'

/** Título da aba e foco no primeiro título da tela. */
export function useScreenTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${getBrand().name}`
    const heading = document.querySelector('h1, h2')
    if (!(heading instanceof HTMLElement)) return
    heading.tabIndex = -1
    heading.focus()
  }, [title])
}
