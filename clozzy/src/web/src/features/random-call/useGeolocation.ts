import { useEffect, useState } from 'react'
import type { Position } from './contract'

export const LOCATION_REFRESH_MS = 60_000
const OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 }
const PERMISSION_DENIED = 1

export type LocationProblem = 'denied' | 'unavailable'

type Reading = { position: Position | null; problem: LocationProblem | null }

const NOTHING: Reading = { position: null, problem: null }

/**
 * Posição do aparelho, pedida ao ligar e renovada a cada 60 s. Fica só na memória.
 * Uma falha na renovação mantém a última posição; a recusa a apaga.
 */
export function useGeolocation({ enabled }: { enabled: boolean }) {
  const [reading, setReading] = useState(NOTHING)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!enabled) return
    let isActive = true

    function read() {
      if (!navigator.geolocation) {
        setReading({ position: null, problem: 'unavailable' })
        return
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (isActive) setReading({ position: { lat: coords.latitude, lng: coords.longitude }, problem: null })
        },
        ({ code }) => {
          if (!isActive) return
          if (code !== PERMISSION_DENIED) {
            setReading((last) => (last.position ? last : { position: null, problem: 'unavailable' }))
            return
          }
          window.clearInterval(timer)
          setReading({ position: null, problem: 'denied' })
        },
        OPTIONS,
      )
    }

    const timer = window.setInterval(read, LOCATION_REFRESH_MS)
    read()
    return () => {
      isActive = false
      window.clearInterval(timer)
      setReading(NOTHING)
    }
  }, [enabled, attempt])

  return {
    ...(enabled ? reading : NOTHING),
    retry: () => {
      setReading(NOTHING)
      setAttempt((current) => current + 1)
    },
  }
}
