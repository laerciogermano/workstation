import { createPresenceFilter, detectFacePresent, DETECT_INTERVAL_MS } from './facePresence'

type Options = {
  camera: MediaStreamTrack
  /** o que valia antes (a câmera pode ter sido invertida com o vídeo preto) */
  wasPresent: boolean
  /** `null` = o detector falhou */
  onPresence: (isPresent: boolean | null) => void
}

/** Analisa a trilha da câmera, uma leitura de cada vez, até a função devolvida ser chamada. */
export function watchFace({ camera, wasPresent, onPresence }: Options) {
  const filter = createPresenceFilter(wasPresent)
  const video = document.createElement('video')
  let isActive = true
  let timer: number | undefined

  async function read() {
    const hasFace = await detectFacePresent(video)
    if (!isActive) return
    if (hasFace !== null) onPresence(filter(hasFace, performance.now()))
    timer = window.setTimeout(next, DETECT_INTERVAL_MS)
  }

  /** Sem detector, a chamada segue com o vídeo real. */
  function fail(error: unknown) {
    if (!isActive) return
    console.warn('face gate', error instanceof Error ? error.message : 'erro')
    onPresence(null)
  }

  const next = () => void read().catch(fail)

  async function begin() {
    video.muted = true
    video.playsInline = true
    video.srcObject = new MediaStream([camera])
    await video.play()
    if (isActive) next()
  }

  void begin().catch(fail)

  return () => {
    isActive = false
    window.clearTimeout(timer)
    video.srcObject = null
  }
}
