import { useSyncExternalStore } from 'react'

type Toast = { id: number; message: string }

let current: Toast | null = null
let nextId = 0
const listeners = new Set<() => void>()

function publish(next: Toast | null) {
  current = next
  listeners.forEach((listener) => listener())
}

/** Retorno curto que sobrevive à troca de tela. */
export const showToast = (message: string) => publish({ id: ++nextId, message })

export const dismissToast = () => publish(null)

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useCurrentToast = () => useSyncExternalStore(subscribe, () => current)
