import { useEffect, useEffectEvent, type RefObject } from 'react'

const SCAN_INTERVAL_MS = 150

type Options = {
  active: boolean
  videoRef: RefObject<HTMLVideoElement | null>
  onCode: (code: string) => void
  /** sem câmera, sem permissão ou sem leitor */
  onUnavailable: () => void
}

/** Lê o QR pela câmera enquanto `active`. Para as trilhas ao sair. */
export function useQrScanner({ active, videoRef, onCode, onUnavailable }: Options) {
  const found = useEffectEvent(onCode)
  const unavailable = useEffectEvent(onUnavailable)

  useEffect(() => {
    if (!active) return
    let stopped = false
    let stream: MediaStream | undefined
    let timer: number | undefined
    const stop = () => {
      stopped = true
      window.clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }

    async function start() {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      if (stopped) {
        media.getTracks().forEach((track) => track.stop())
        return
      }
      stream = media
      const video = videoRef.current
      if (!video) throw new Error('video_missing')
      video.srcObject = media
      const { createQrDetector } = await import('./qrDetector')
      const [detector] = await Promise.all([createQrDetector(), video.play()])

      async function scan(source: HTMLVideoElement) {
        // um quadro ilegível não interrompe a leitura
        const [match] = await detector.detect(source).catch(() => [])
        if (stopped) return
        if (match?.rawValue) {
          stop()
          found(match.rawValue)
          return
        }
        timer = window.setTimeout(() => void scan(source), SCAN_INTERVAL_MS)
      }
      if (!stopped) await scan(video)
    }

    start().catch(() => {
      if (stopped) return
      stop()
      unavailable()
    })
    return stop
  }, [active, videoRef])
}
