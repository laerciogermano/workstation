/** o `captureStream` só emite quadro quando o canvas é redesenhado */
const REDRAW_MS = 125
const FALLBACK = { width: 640, height: 480 }

/** Uma trilha de vídeo toda preta, do tamanho da câmera. `stop` encerra. */
export function createBlackTrack(camera: MediaStreamTrack) {
  const { width = FALLBACK.width, height = FALLBACK.height } = camera.getSettings?.() ?? FALLBACK
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return null
  const paint = () => {
    context.fillStyle = '#000000'
    context.fillRect(0, 0, width, height)
  }
  paint()
  const track = canvas.captureStream(1_000 / REDRAW_MS).getVideoTracks()[0]
  if (!track) return null
  const timer = window.setInterval(paint, REDRAW_MS)
  return {
    track,
    stop: () => {
      window.clearInterval(timer)
      track.stop()
    },
  }
}
