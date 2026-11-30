import { useEffect, useRef, useState } from 'react'

export type MediaKind = 'camera' | 'microphone'
export type MediaProblem = 'denied' | 'unavailable'

const VIDEO: MediaTrackConstraints = {
  width: { ideal: 640 },
  height: { ideal: 480 },
  frameRate: { ideal: 24, max: 24 },
  facingMode: 'user',
}
const TRACK_KIND = { camera: 'video', microphone: 'audio' } as const
const NONE: Record<MediaKind, boolean> = { camera: false, microphone: false }
const BOTH: MediaKind[] = ['camera', 'microphone']

function problemOf(error: unknown): MediaProblem {
  // DOMException nem sempre é `instanceof Error`
  const name = typeof error === 'object' && error && 'name' in error ? error.name : ''
  return name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable'
}

const stopAll = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop())

async function permissionState(name: MediaKind): Promise<PermissionState | 'unknown'> {
  try {
    if (!navigator.permissions?.query) return 'unknown'
    const status = await navigator.permissions.query({ name } as PermissionDescriptor)
    return status.state
  } catch {
    return 'unknown'
  }
}

/** `true` só quando câmera e microfone já estão liberados neste navegador. */
export async function mediaAlreadyAllowed(): Promise<boolean> {
  const [camera, microphone] = await Promise.all([permissionState('camera'), permissionState('microphone')])
  return camera === 'granted' && microphone === 'granted'
}

/**
 * Câmera e microfone: cada um é pedido uma vez, e o mesmo `MediaStream` atravessa os pulos.
 * As trilhas param ao sair da tela.
 */
export function useLocalMedia() {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [granted, setGranted] = useState(NONE)
  const [problem, setProblem] = useState<MediaProblem | null>(null)
  const [isCameraOff, setCameraOff] = useState(false)
  const [isMuted, setMuted] = useState(false)
  const streamRef = useRef<MediaStream | null>(null)
  const pending = useRef(new Map<MediaKind, Promise<void>>())
  const isMounted = useRef(true)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
      stopAll(streamRef.current)
      streamRef.current = null
    }
  }, [])

  const has = (kind: MediaKind) =>
    Boolean(streamRef.current?.getTracks().some((track) => track.kind === TRACK_KIND[kind]))

  async function open(kinds: MediaKind[]) {
    const next = await navigator.mediaDevices.getUserMedia({
      video: kinds.includes('camera') ? VIDEO : false,
      audio: kinds.includes('microphone'),
    })
    // a pessoa saiu da tela enquanto o navegador perguntava
    if (!isMounted.current) return stopAll(next)
    if (streamRef.current) next.getTracks().forEach((track) => streamRef.current?.addTrack(track))
    else streamRef.current = next
    setStream(streamRef.current)
    setGranted({ camera: has('camera'), microphone: has('microphone') })
  }

  /** `null` = alguma permissão faltou; `problem` diz por quê. */
  async function request(kinds: MediaKind[] = BOTH): Promise<MediaStream | null> {
    setProblem(null)
    const missing = kinds.filter((kind) => !has(kind) && !pending.current.has(kind))
    if (missing.length > 0) {
      const opening = open(missing).finally(() => missing.forEach((kind) => pending.current.delete(kind)))
      missing.forEach((kind) => pending.current.set(kind, opening))
    }
    try {
      await Promise.all(kinds.map((kind) => pending.current.get(kind)))
    } catch (error) {
      setProblem(problemOf(error))
      return null
    }
    return kinds.every(has) ? streamRef.current : null
  }

  function toggle(kind: MediaKind, isOff: boolean) {
    streamRef.current
      ?.getTracks()
      .filter((track) => track.kind === TRACK_KIND[kind])
      .forEach((track) => (track.enabled = isOff))
  }

  return {
    stream,
    granted,
    problem,
    isCameraOff,
    isMuted,
    request,
    toggleCamera: () => {
      toggle('camera', isCameraOff)
      setCameraOff(!isCameraOff)
    },
    toggleMute: () => {
      toggle('microphone', isMuted)
      setMuted(!isMuted)
    },
  }
}
