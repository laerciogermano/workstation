import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, codeOf } from '@/shared/api/http'
import { signInWithBadge } from '@/shared/auth/session'
import { sessionKey } from './keys'
import { BadgeSignInView } from './ui/BadgeSignInView'
import { useScreenTitle } from './useScreenTitle'

type Detected = { rawValue?: string }

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Detected[]> }
  }
}

/** F07: câmera ou código. Sem câmera, fica o campo. */
export function BadgeSignInScreen() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const videoRef = useRef<HTMLVideoElement>(null)
  const submitRef = useRef<(code: string, reactivate?: boolean) => void>(() => undefined)
  const [mode, setMode] = useState<'camera' | 'code'>('camera')
  const [code, setCode] = useState('')
  const [cameraUnavailable, setCameraUnavailable] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  useScreenTitle('Entrar com crachá')

  const enter = useMutation({
    mutationFn: (input: { code: string; reactivate?: boolean }) => signInWithBadge(input),
    onSuccess: (session) => {
      queryClient.setQueryData(sessionKey, session)
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' })
      void navigate('/')
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'account_deactivated') setConfirmOpen(true)
    },
  })

  submitRef.current = (value: string, reactivate = false) => {
    setCode(value)
    enter.mutate({ code: value, reactivate })
  }

  useEffect(() => {
    if (mode !== 'camera') return
    const Detector = window.BarcodeDetector
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setCameraUnavailable(true)
      setMode('code')
      return
    }
    let cancelled = false
    let stream: MediaStream | undefined
    const detector = new Detector({ formats: ['qr_code'] })
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then(async (media) => {
        if (cancelled) {
          media.getTracks().forEach((track) => track.stop())
          return
        }
        stream = media
        const video = videoRef.current
        if (!video) return
        video.srcObject = media
        await video.play()
        const scan = async () => {
          if (cancelled) return
          try {
            const found = await detector.detect(video)
            const value = found[0]?.rawValue
            if (value) {
              cancelled = true
              submitRef.current(value)
              return
            }
          } catch {
            // o próximo quadro tenta de novo
          }
          if (!cancelled) requestAnimationFrame(() => void scan())
        }
        void scan()
      })
      .catch(() => {
        if (cancelled) return
        setCameraUnavailable(true)
        setMode('code')
      })
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [mode])

  const errorCode = enter.isError && !(enter.error instanceof ApiError && enter.error.code === 'account_deactivated') ? codeOf(enter.error) : undefined

  return (
    <BadgeSignInView
      mode={mode}
      onUseCamera={() => setMode('camera')}
      onTypeCode={() => setMode('code')}
      cameraUnavailable={cameraUnavailable}
      video={<video ref={videoRef} muted playsInline autoPlay aria-label="câmera do crachá" />}
      code={code}
      onCodeChange={setCode}
      onSubmit={() => submitRef.current(code)}
      busy={enter.isPending}
      errorCode={errorCode}
      confirm={
        confirmOpen
          ? {
              action: 'reactivate',
              busy: enter.isPending,
              onConfirm: () => submitRef.current(code, true),
              onCancel: () => setConfirmOpen(false),
            }
          : undefined
      }
    />
  )
}
