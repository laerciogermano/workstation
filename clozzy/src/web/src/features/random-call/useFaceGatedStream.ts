import { useEffect, useEffectEvent, useState } from 'react'
import { createBlackTrack } from './blackTrack'
import { FACE_GATE_ENABLED } from './flags'
import { watchFace } from './watchFace'

/**
 * Gate de rosto: sem rosto, o que sai (prévia e par) é um quadro preto; o áudio não muda.
 * Com rosto, com a detecção desligada ou se ela falhar, sai a própria câmera.
 * Nada é enviado para fora do aparelho. `facePresent: null` = ainda não se sabe.
 */
export function useFaceGatedStream(stream: MediaStream | null, { enabled }: { enabled: boolean }) {
  const camera = stream?.getVideoTracks()[0]
  const isActive = FACE_GATE_ENABLED && enabled && Boolean(camera)
  const [facePresent, setFacePresent] = useState<boolean | null>(null)
  const [black, setBlack] = useState<MediaStream | null>(null)
  /** o que valia antes: com o vídeo preto, a câmera invertida continua preta até achar um rosto */
  const wasPresent = useEffectEvent(() => facePresent ?? true)
  const isHidden = isActive && facePresent === false

  useEffect(() => {
    if (!isActive || !camera) return
    return watchFace({ camera, wasPresent: wasPresent(), onPresence: setFacePresent })
  }, [isActive, camera])

  useEffect(() => {
    if (!isHidden || !stream || !camera) return
    const cover = createBlackTrack(camera)
    if (!cover) return
    // o canvas é um sistema externo: o stream só existe depois de criado
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBlack(new MediaStream([...stream.getTracks().filter((track) => track.kind === 'audio'), cover.track]))
    return () => {
      cover.stop()
      setBlack(null)
    }
  }, [isHidden, stream, camera])

  return { gatedStream: isHidden && black ? black : stream, facePresent }
}
