import { useSyncExternalStore } from 'react'

export type CallMode = 'random' | 'nearby'

/** só atravessa a recarga pedida pela própria pessoa */
const KEPT_MODE = 'clozzy:modo-da-chamada'

function takeKeptMode(): CallMode {
  const kept = window.sessionStorage.getItem(KEPT_MODE)
  window.sessionStorage.removeItem(KEPT_MODE)
  return kept === 'nearby' ? 'nearby' : 'random'
}

/** O modo vale enquanto a visita durar. A API pode recusar Pessoas próximas: a entrada some. */
let mode: CallMode = takeKeptMode()
let isNearbyDisabled = false
const listeners = new Set<() => void>()

const notify = () => listeners.forEach((listener) => listener())

export function setCallMode(next: CallMode) {
  mode = next
  notify()
}

/** EP03 RN-10: o Safari só relê a permissão de localização depois de recarregar. */
export function reloadKeepingMode() {
  window.sessionStorage.setItem(KEPT_MODE, mode)
  window.location.reload()
}

export function setNearbyDisabled(next: boolean) {
  isNearbyDisabled = next
  if (next) mode = 'random'
  notify()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useCallMode = () => useSyncExternalStore(subscribe, () => mode)
export const useIsNearbyDisabled = () => useSyncExternalStore(subscribe, () => isNearbyDisabled)
