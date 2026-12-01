import { useEffect, useId, useRef, useState } from 'react'
import { Avatar } from './Avatar'
import { Button } from './Button'
import { ButtonRow } from './ButtonRow'
import { Hint } from './Hint'
import styles from './AvatarEditor.module.css'

const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_BYTES = 5 * 1024 * 1024

type Props = {
  currentUrl: string | null
  value: File | null
  onValueChange: (file: File | null) => void
  onInvalid: (code: 'unsupported_media_type' | 'payload_too_large') => void
  disabled?: boolean
  hint?: string
  galleryLabel?: string
  cameraLabel?: string
}

function validate(file: File): 'unsupported_media_type' | 'payload_too_large' | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'unsupported_media_type'
  if (file.size > MAX_BYTES) return 'payload_too_large'
  return null
}

export function AvatarEditor({
  currentUrl,
  value,
  onValueChange,
  onInvalid,
  disabled,
  hint = 'toque para escolher',
  galleryLabel = 'galeria',
  cameraLabel = 'câmera',
}: Props) {
  const galleryId = useId()
  const cameraId = useId()
  const galleryRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!value) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(value)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [value])

  const pick = (file: File | undefined) => {
    if (!file) return
    const code = validate(file)
    if (code) {
      onInvalid(code)
      return
    }
    onValueChange(file)
  }

  return (
    <div className={styles.editor}>
      <Avatar src={preview ?? currentUrl} size="xl" alt="foto de perfil" />
      <Hint align="center">{hint}</Hint>
      <ButtonRow>
        <Button variant="sec" icon="image" disabled={disabled} onPress={() => galleryRef.current?.click()}>
          {galleryLabel}
        </Button>
        <Button variant="sec" icon="camera" disabled={disabled} onPress={() => cameraRef.current?.click()}>
          {cameraLabel}
        </Button>
      </ButtonRow>
      <input
        id={galleryId}
        ref={galleryRef}
        className={styles.input}
        type="file"
        accept={ACCEPT}
        disabled={disabled}
        onChange={(event) => {
          pick(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <input
        id={cameraId}
        ref={cameraRef}
        className={styles.input}
        type="file"
        accept={ACCEPT}
        capture="user"
        disabled={disabled}
        onChange={(event) => {
          pick(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </div>
  )
}
