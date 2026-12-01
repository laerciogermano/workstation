import { useSyncExternalStore } from 'react'

export type CallMode = 'random' | 'nearby'

/** O modo vale enquanto a visita durar. A API pode recusar Pessoas próximas: a entrada some. */
let mode: CallMode = 'random'
let isNearbyDisabled = false
const listeners = new Set<() => void>()

const notify = () => listeners.forEach((listener) => listener())

export function setCallMode(next: CallMode) {
  mode = next
  notify()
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
