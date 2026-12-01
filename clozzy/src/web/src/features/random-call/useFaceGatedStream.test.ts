import { renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { calls, faceWatch, FakeMediaStream } from '@/test/call'
import { useFaceGatedStream } from './useFaceGatedStream'

const camera = { kind: 'video', enabled: true, stop: () => {} }
const microphone = { kind: 'audio', enabled: true, stop: () => {} }
const stream = new FakeMediaStream([camera, microphone]) as unknown as MediaStream

const setup = (enabled = true) =>
  renderHook((isEnabled: boolean) => useFaceGatedStream(stream, { enabled: isEnabled }), { initialProps: enabled })

describe('useFaceGatedStream', () => {
  test('antes da primeira leitura sai a própria câmera', () => {
    const { result } = setup()
    expect(result.current).toEqual({ gatedStream: stream, facePresent: null })
  })

  test('sem rosto sai o preto com o mesmo áudio, sem a trilha da câmera', () => {
    const { result } = setup()
    faceWatch().see(false)
    expect(result.current.facePresent).toBe(false)
    expect(result.current.gatedStream?.getTracks()).toEqual([microphone, calls.covers[0]?.track])
    expect(stream.getTracks()).toEqual([camera, microphone])
  })

  test('com rosto de novo volta a câmera e o preto é encerrado', () => {
    const { result } = setup()
    faceWatch().see(false)
    faceWatch().see(true)
    expect(result.current.gatedStream).toBe(stream)
    expect(calls.covers[0]?.stop).toHaveBeenCalled()
  })

  test('desligado não lê a câmera', () => {
    const { result } = setup(false)
    expect(calls.faces).toHaveLength(0)
    expect(result.current.gatedStream).toBe(stream)
  })

  test('ao sair da tela, a leitura e o preto param', () => {
    const { unmount } = setup()
    faceWatch().see(false)
    unmount()
    expect(faceWatch().stop).toHaveBeenCalled()
    expect(calls.covers[0]?.stop).toHaveBeenCalled()
  })
})
