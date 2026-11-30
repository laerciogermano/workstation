import { useEffect, type RefObject } from 'react'

/** Liga o `MediaStream` ao `<video>`: `srcObject` não é atributo do React. */
export function useVideoStream(ref: RefObject<HTMLVideoElement | null>, stream: MediaStream | null) {
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [ref, stream])
}
