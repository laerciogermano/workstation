import modelUrl from './models/blaze_face_short_range.tflite?url'

export const DETECT_INTERVAL_MS = 125
export const ABSENT_AFTER_MS = 300
export const PRESENT_AFTER_MS = 150
/** largura do quadro analisado: menos CPU */
const ANALYSIS_WIDTH = 320

type Detect = (frame: HTMLCanvasElement) => Promise<boolean>

type NativeFaceDetector = new (options: { fastMode: boolean; maxDetectedFaces: number }) => {
  detect: (source: HTMLCanvasElement) => Promise<unknown[]>
}

declare global {
  interface Window {
    /** Shape Detection API: só alguns navegadores têm */
    FaceDetector?: NativeFaceDetector
  }
}

/** MediaPipe em WASM, com o código e o modelo servidos pela própria web. Só quando falta o nativo. */
async function loadMediaPipe(): Promise<Detect> {
  const [{ FaceDetector, FilesetResolver }, simd, plain] = await Promise.all([
    import('@mediapipe/tasks-vision'),
    Promise.all([
      import('@mediapipe/tasks-vision/vision_wasm_internal.js?url'),
      import('@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'),
    ]),
    Promise.all([
      import('@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url'),
      import('@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url'),
    ]),
  ])
  const [loader, binary] = (await FilesetResolver.isSimdSupported()) ? simd : plain
  const detector = await FaceDetector.createFromOptions(
    { wasmLoaderPath: loader.default, wasmBinaryPath: binary.default },
    { baseOptions: { modelAssetPath: modelUrl }, runningMode: 'IMAGE' },
  )
  return async (frame) => detector.detect(frame).detections.length > 0
}

async function loadDetector(): Promise<Detect> {
  const Native = window.FaceDetector
  if (!Native) return loadMediaPipe()
  const detector = new Native({ fastMode: true, maxDetectedFaces: 1 })
  return async (frame) => (await detector.detect(frame)).length > 0
}

let loading: Promise<Detect> | null = null
let canvas: HTMLCanvasElement | null = null

/** Há rosto no quadro atual do vídeo? `null` = ainda não há imagem. Rejeita se o detector falhar. */
export async function detectFacePresent(video: HTMLVideoElement): Promise<boolean | null> {
  loading ??= loadDetector().catch((error: unknown) => {
    loading = null
    throw error
  })
  const detect = await loading
  if (!video.videoWidth) return null
  canvas ??= document.createElement('canvas')
  canvas.width = ANALYSIS_WIDTH
  canvas.height = Math.round((ANALYSIS_WIDTH * video.videoHeight) / video.videoWidth)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('sem canvas 2d')
  context.drawImage(video, 0, 0, canvas.width, canvas.height)
  return detect(canvas)
}

/**
 * Histerese: some só depois de 300 ms sem rosto e volta depois de 150 ms com rosto.
 * Assim o vídeo não pisca quando a pessoa vira o rosto.
 */
export function createPresenceFilter(initial = true) {
  let isPresent = initial
  let changingSince: number | null = null
  return (hasFace: boolean, now: number): boolean => {
    if (hasFace === isPresent) {
      changingSince = null
      return isPresent
    }
    changingSince ??= now
    if (now - changingSince >= (hasFace ? PRESENT_AFTER_MS : ABSENT_AFTER_MS)) {
      isPresent = hasFace
      changingSince = null
    }
    return isPresent
  }
}
