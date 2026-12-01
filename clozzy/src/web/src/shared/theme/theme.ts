import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'
import { getBrand, type ThemeId } from '@/shared/brand/brand'

/** `preto` = Escuro (padrão) · `branco-preto` = Claro. */
export type Theme = ThemeId

const KEY = 'clozzy.tema'
const listeners = new Set<() => void>()
/** a chamada está na tela: a barra do navegador fica preta nos dois temas */
let isCallShown = false

export function getTheme(): Theme {
  return localStorage.getItem(KEY) === 'branco-preto' ? 'branco-preto' : 'preto'
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.tema = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      'content',
      isCallShown
        ? '#000000'
        : (getBrand().colors[theme].surface ?? (theme === 'branco-preto' ? '#ffffff' : '#000000')),
    )
}

/** RNF-30: com a chamada na tela, o fundo da página e a barra do navegador (iOS) ficam pretos. */
export function useCallBackdrop(isShown: boolean) {
  useLayoutEffect(() => {
    if (!isShown) return
    const paint = (value: boolean) => {
      isCallShown = value
      document.documentElement.toggleAttribute('data-chamada', value)
      applyTheme(getTheme())
    }
    paint(true)
    return () => paint(false)
  }, [isShown])
}

export function setTheme(theme: Theme) {
  localStorage.setItem(KEY, theme)
  applyTheme(theme)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Vale na hora e fica salvo no aparelho. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme)
  useEffect(() => applyTheme(theme), [theme])
  return [theme, setTheme] as const
}
