import { useSyncExternalStore } from 'react'

/** A API recusa a fila com `random_call_disabled`: a web esconde a entrada até recarregar. */
let isDisabled = false
const listeners = new Set<() => void>()

export function setRandomCallDisabled(next: boolean) {
  isDisabled = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useIsRandomCallDisabled = () => useSyncExternalStore(subscribe, () => isDisabled)
