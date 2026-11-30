import { useSyncExternalStore } from 'react'

/** Mesmo corte do CSS: desktop a partir de 768 px. */
const PHONE = '(max-width: 767px)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function useIsPhone() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches)
}
