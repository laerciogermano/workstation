import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import styles from './SelfPip.module.css'
import { useVideoStream } from './useVideoStream'

const KEY_STEP = 16
const SIZE_STEP = 32
/** abaixo disso o toque não é arrasto (o dedo treme) */
const DRAG_THRESHOLD = 6
/** largura do quadro no celular, se o navegador ainda não mediu */
const BASE_WIDTH = 81
/** retrato de celular: 9 de largura por 16 de altura (RN-19) */
const RATIO = 9 / 16
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
}
const RESIZE: Record<string, number> = { '+': SIZE_STEP, '=': SIZE_STEP, '-': -SIZE_STEP }
const RESET = ['0', 'Escape']

type Position = { left: number; top: number }
/** `null` = original · `large` = o maior do toque · número = largura escolhida */
type Size = null | 'large' | number
type Point = { x: number; y: number }

type Props = { stream: MediaStream | null; isCameraOff?: boolean; mirrored?: boolean }

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0))
const distance = ([a, b]: Point[]) => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0)

/** Posição pedida, sem sair do palco. */
function within(element: HTMLElement, { left, top }: Position): Position {
  const stage = element.offsetParent as HTMLElement | null
  if (!stage) return { left, top }
  return {
    left: clamp(left, stage.clientWidth - element.offsetWidth),
    top: clamp(top, stage.clientHeight - element.offsetHeight),
  }
}

/** A maior largura que ainda cabe no palco, em 9:16. */
function widest(element: HTMLElement) {
  const stage = element.offsetParent as HTMLElement | null
  return stage ? Math.min(stage.clientWidth, stage.clientHeight * RATIO) : Number.POSITIVE_INFINITY
}

/** o que o dedo ou o mouse está fazendo com o quadro */
type Grip =
  | { kind: 'move'; left: number; top: number; startX: number; startY: number; isDragging: boolean }
  /** `right` é a borda que fica parada */
  | { kind: 'resize'; width: number; right: number; startX: number; startY: number }
  | { kind: 'pinch'; width: number; right: number; span: number }

/**
 * Seu quadro: arrasta com o dedo, o mouse ou as setas. O tamanho é livre: puxe o canto,
 * abra com dois dedos ou use + e −. Um toque volta ao original (no original, aumenta).
 * Posição e tamanho valem só nesta visita e não mudam o vídeo enviado ao par.
 */
export function SelfPip({ stream, isCameraOff, mirrored = true }: Props) {
  const pip = useRef<HTMLButtonElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const grip = useRef<Grip | null>(null)
  const fingers = useRef(new Map<number, Point>())
  const baseWidth = useRef(BASE_WIDTH)
  const wasDragged = useRef(false)
  const [position, setPosition] = useState<Position | null>(null)
  const [size, setSize] = useState<Size>(null)
  useVideoStream(video, stream)

  // maior, o quadro arrastado para a beirada passaria do palco
  useLayoutEffect(() => {
    const element = pip.current
    if (!element) return
    if (size === null) baseWidth.current = element.offsetWidth || BASE_WIDTH
    setPosition((current) => current && within(element, current))
  }, [size])

  /** Muda a largura sem passar do palco; no tamanho original, volta a `null`. */
  function resize(element: HTMLElement, width: number, right: number) {
    const next = Math.round(Math.min(width, widest(element)))
    const isOriginal = next <= baseWidth.current
    setSize(isOriginal ? null : next)
    const shown = isOriginal ? baseWidth.current : next
    // quadro arrastado: a borda direita fica no lugar
    setPosition((current) => current && { left: Math.max(right - shown, 0), top: current.top })
  }

  const edgeOf = (element: HTMLElement) => ({
    width: element.offsetWidth || baseWidth.current,
    right: element.offsetLeft + element.offsetWidth,
  })

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    const { currentTarget: element, clientX, clientY, pointerId } = event
    fingers.current.set(pointerId, { x: clientX, y: clientY })
    element.setPointerCapture(pointerId)
    if (fingers.current.size === 2) {
      wasDragged.current = true
      grip.current = { kind: 'pinch', ...edgeOf(element), span: distance([...fingers.current.values()]) }
      return
    }
    wasDragged.current = false
    if (event.target instanceof Element && event.target.closest('[data-resize]')) {
      grip.current = { kind: 'resize', ...edgeOf(element), startX: clientX, startY: clientY }
      return
    }
    grip.current = {
      kind: 'move',
      left: clientX - element.offsetLeft,
      top: clientY - element.offsetTop,
      startX: clientX,
      startY: clientY,
      isDragging: false,
    }
  }

  function onPointerMove({ currentTarget, clientX, clientY, pointerId }: PointerEvent<HTMLButtonElement>) {
    if (fingers.current.has(pointerId)) fingers.current.set(pointerId, { x: clientX, y: clientY })
    const held = grip.current
    if (!held) return
    if (held.kind === 'pinch') {
      const span = distance([...fingers.current.values()])
      if (held.span && span) resize(currentTarget, (held.width * span) / held.span, held.right)
      return
    }
    const moved = Math.hypot(clientX - held.startX, clientY - held.startY) > DRAG_THRESHOLD
    if (held.kind === 'resize') {
      if (!moved && !wasDragged.current) return
      wasDragged.current = true
      // puxar para a esquerda ou para baixo aumenta: vale o eixo que mais andou
      const across = held.startX - clientX
      const down = (clientY - held.startY) * RATIO
      resize(currentTarget, held.width + (Math.abs(across) > Math.abs(down) ? across : down), held.right)
      return
    }
    held.isDragging ||= moved
    if (!held.isDragging) return
    wasDragged.current = true
    setPosition(within(currentTarget, { left: clientX - held.left, top: clientY - held.top }))
  }

  function release({ pointerId }: PointerEvent<HTMLButtonElement>) {
    fingers.current.delete(pointerId)
    // o dedo que sobra do gesto de dois não arrasta o quadro
    grip.current = null
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    // Enter e espaço viram clique: aumentam ou voltam
    wasDragged.current = false
    const { currentTarget: element, key } = event
    const grow = RESIZE[key]
    const step = ARROWS[key]
    if (!grow && !step && !(RESET.includes(key) && size !== null)) return
    event.preventDefault()
    if (grow) {
      const { width, right } = edgeOf(element)
      resize(element, width + grow, right)
    } else if (step) {
      setPosition(within(element, { left: element.offsetLeft + step[0], top: element.offsetTop + step[1] }))
    } else {
      setSize(null)
    }
  }

  /** o fim do arrasto também dispara um clique */
  function onClick() {
    if (!wasDragged.current) setSize((current) => (current === null ? 'large' : null))
    wasDragged.current = false
  }

  const width = typeof size === 'number' ? size : null
  const place = position ? { ...position, right: 'auto' } : undefined

  return (
    <button
      ref={pip}
      type="button"
      className={styles.pip}
      data-large={size === 'large' || undefined}
      data-sized={width !== null || undefined}
      aria-pressed={size !== null}
      aria-keyshortcuts="+ - 0"
      style={width === null ? place : ({ ...place, '--pip-width': `${width}px` } as CSSProperties)}
      aria-label="você: arraste ou use as setas para mover seu quadro"
      aria-description="Mais e menos mudam o tamanho. Enter volta ao original."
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
      <span className={styles.grip} data-resize aria-hidden="true" />
    </button>
  )
}
