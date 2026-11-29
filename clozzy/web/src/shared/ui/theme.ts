import { useEffect, useSyncExternalStore } from 'react'

/** `preto` = Escuro (padrão) · `claro` = Claro. */
export type Theme = 'preto' | 'claro'

const KEY = 'clozzy.tema'
const listeners = new Set<() => void>()

export function getTheme(): Theme {
  return localStorage.getItem(KEY) === 'claro' ? 'claro' : 'preto'
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.tema = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'claro' ? '#ffffff' : '#000000')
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
