const MAX_WIDTH = 640

/** Um quadro do vídeo remoto em JPEG, para a denúncia. `undefined` = ainda não há imagem. */
export function captureFrame(video: HTMLVideoElement | null): Promise<Blob | undefined> {
  if (!video?.videoWidth) return Promise.resolve(undefined)
  const scale = Math.min(1, MAX_WIDTH / video.videoWidth)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(video.videoWidth * scale)
  canvas.height = Math.round(video.videoHeight * scale)
  const context = canvas.getContext('2d')
  if (!context) return Promise.resolve(undefined)
  context.drawImage(video, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? undefined), 'image/jpeg', 0.85))
}
