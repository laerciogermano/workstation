import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import styles from './SelfPip.module.css'
import { useVideoStream } from './useVideoStream'

const KEY_STEP = 16
/** abaixo disso o toque não é arrasto (o dedo treme) */
const DRAG_THRESHOLD = 6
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

type Grip = { left: number; top: number; startX: number; startY: number; isDragging: boolean }

/**
 * Seu quadro: arrasta com o dedo, o mouse ou as setas; um toque aumenta e outro volta.
 * Posição e tamanho valem só nesta visita e não mudam o vídeo enviado ao par.
 */
export function SelfPip({ stream, isCameraOff, mirrored = true }: Props) {
  const pip = useRef<HTMLButtonElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const grip = useRef<Grip | null>(null)
  const wasDragged = useRef(false)
  const [position, setPosition] = useState<Position | null>(null)
  const [isLarge, setLarge] = useState(false)
  useVideoStream(video, stream)

  // maior, o quadro arrastado para a beirada passaria do palco
  useLayoutEffect(() => {
    const element = pip.current
    if (element) setPosition((current) => current && within(element, current))
  }, [isLarge])

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    const { currentTarget: element, clientX, clientY } = event
    wasDragged.current = false
    grip.current = {
      left: clientX - element.offsetLeft,
      top: clientY - element.offsetTop,
      startX: clientX,
      startY: clientY,
      isDragging: false,
    }
    element.setPointerCapture(event.pointerId)
  }

  function onPointerMove({ currentTarget, clientX, clientY }: PointerEvent<HTMLButtonElement>) {
    const held = grip.current
    if (!held) return
    held.isDragging ||= Math.hypot(clientX - held.startX, clientY - held.startY) > DRAG_THRESHOLD
    if (!held.isDragging) return
    wasDragged.current = true
    setPosition(within(currentTarget, { left: clientX - held.left, top: clientY - held.top }))
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    // Enter e espaço viram clique: aumentam o quadro
    wasDragged.current = false
    const step = ARROWS[event.key]
    if (!step) return
    event.preventDefault()
    const { currentTarget: element } = event
    setPosition(within(element, { left: element.offsetLeft + step[0], top: element.offsetTop + step[1] }))
  }

  /** o fim do arrasto também dispara um clique */
  function onClick() {
    if (!wasDragged.current) setLarge((current) => !current)
    wasDragged.current = false
  }

  const release = () => (grip.current = null)

  return (
    <button
      ref={pip}
      type="button"
      className={styles.pip}
      data-large={isLarge || undefined}
      aria-pressed={isLarge}
      style={position ? { ...position, right: 'auto' } : undefined}
      aria-label="você: arraste ou use as setas para mover seu quadro"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
      onClick={onClick}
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
