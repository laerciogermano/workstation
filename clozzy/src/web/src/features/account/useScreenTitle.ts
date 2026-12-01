import { useEffect } from 'react'
import { getBrand } from '@/shared/brand/brand'

/** Título da aba e foco no primeiro título da tela. `null` = a tela de dentro cuida. */
export function useScreenTitle(title: string | null) {
  useEffect(() => {
    if (title === null) return
    const { name } = getBrand()
    document.title = title ? `${title} · ${name}` : name
    // o que está coberto (a chamada sob a Conta) fica `inert` e não recebe o foco
    const heading = [...document.querySelectorAll<HTMLElement>('h1, h2')].find((item) => !item.closest('[inert]'))
    if (!heading) return
    heading.tabIndex = -1
    heading.focus()
  }, [title])
}
