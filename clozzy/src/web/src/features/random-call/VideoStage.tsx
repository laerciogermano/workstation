import type { RefObject } from 'react'
import styles from './VideoStage.module.css'
import { useVideoStream } from './useVideoStream'

type Props = {
  ref: RefObject<HTMLVideoElement | null>
  stream: MediaStream | null
  /** o que está acontecendo enquanto não há vídeo */
  status?: string
}

/** Vídeo do par, na altura máxima. */
export function VideoStage({ ref, stream, status }: Props) {
  useVideoStream(ref, stream)
  return (
    <div className={styles.stage}>
      <video ref={ref} className={styles.video} autoPlay playsInline aria-label="vídeo da outra pessoa" />
      <p className={styles.status} role="status">
        {status}
      </p>
    </div>
  )
}
