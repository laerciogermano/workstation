import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import styles from './SelfPip.module.css'
import { useVideoStream } from './useVideoStream'

const KEY_STEP = 16
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
}

type Position = { left: number; top: number }

type Props = { stream: MediaStream | null; isCameraOff?: boolean; mirrored?: boolean }

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0))

/** Posição pedida, sem sair do palco. */
function within(element: HTMLElement, { left, top }: Position): Position {
  const stage = element.offsetParent as HTMLElement | null
  if (!stage) return { left, top }
  return {
    left: clamp(left, stage.clientWidth - element.offsetWidth),
    top: clamp(top, stage.clientHeight - element.offsetHeight),
  }
}

/** Seu quadro: arrasta com o dedo, o mouse ou as setas. A posição vale só nesta visita. */
export function SelfPip({ stream, isCameraOff, mirrored = true }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const grip = useRef<Position | null>(null)
  const [position, setPosition] = useState<Position | null>(null)
  useVideoStream(video, stream)

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    const { currentTarget: element, clientX, clientY } = event
    grip.current = { left: clientX - element.offsetLeft, top: clientY - element.offsetTop }
    element.setPointerCapture(event.pointerId)
  }

  function onPointerMove({ currentTarget, clientX, clientY }: PointerEvent<HTMLButtonElement>) {
    if (!grip.current) return
    setPosition(within(currentTarget, { left: clientX - grip.current.left, top: clientY - grip.current.top }))
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const step = ARROWS[event.key]
    if (!step) return
    event.preventDefault()
    const { currentTarget: element } = event
    setPosition(within(element, { left: element.offsetLeft + step[0], top: element.offsetTop + step[1] }))
  }

  const release = () => (grip.current = null)

  return (
    <button
      type="button"
      className={styles.pip}
      style={position ? { ...position, right: 'auto' } : undefined}
      aria-label="você: arraste ou use as setas para mover seu quadro"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
    >
      <video
        ref={video}
        className={styles.video}
        data-off={isCameraOff || undefined}
        data-mirrored={mirrored || undefined}
        autoPlay
        playsInline
        muted
      />
      <span className={styles.label}>você</span>
    </button>
  )
}
