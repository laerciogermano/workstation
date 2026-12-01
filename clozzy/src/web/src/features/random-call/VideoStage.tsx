import type { RefObject } from 'react'
import styles from './VideoStage.module.css'
import { useVideoStream } from './useVideoStream'

type Props = {
  ref: RefObject<HTMLVideoElement | null>
  stream: MediaStream | null
  /** o que está acontecendo enquanto não há vídeo */
  status?: string
  /** o que a pessoa precisa fazer para aparecer (RN-18) */
  warning?: string
}

/** Vídeo do par, na altura máxima. */
export function VideoStage({ ref, stream, status, warning }: Props) {
  useVideoStream(ref, stream)
  return (
    <div className={styles.stage}>
      <video ref={ref} className={styles.video} autoPlay playsInline aria-label="vídeo da outra pessoa" />
      <div className={styles.messages}>
        {warning ? (
          <p className={styles.warning} role="alert">
            {warning}
          </p>
        ) : null}
        <p className={styles.status} role="status">
          {status}
        </p>
      </div>
    </div>
  )
}
