import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  calls,
  connectPeer,
  endMatch,
  faceWatch,
  fakeLocation,
  FakeMediaStream,
  fakeMedia,
  found,
  peer,
  receiveMatch,
  receiveMessage,
  signaling,
} from '@/test/call'
import { renderApp } from '@/test/render'
import { noContent, problem, server } from '@/test/server'
import { captureFrame } from './captureFrame'
import { playShutter } from './shutterSound'
import { LOCATION_REFRESH_MS } from './useGeolocation'
import { HIDDEN_LEAVE_MS, REPORT_REASON, RESTART_ICE_DELAY_MS, SOCKET_GRACE_MS } from './useRandomCall'

// o jsdom não desenha vídeo nem toca som
vi.mock('./captureFrame', () => ({ captureFrame: vi.fn(() => Promise.resolve(undefined)) }))
vi.mock('./shutterSound', () => ({ playShutter: vi.fn() }))

let phoneQuery: typeof window.matchMedia
beforeEach(() => (phoneQuery = window.matchMedia))
afterEach(() => {
  vi.useRealTimers()
  vi.mocked(playShutter).mockClear()
  window.matchMedia = phoneQuery
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
})

const asDesktop = () => {
  window.matchMedia = (media) =>
    ({ media, matches: false, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const clock = () => screen.getByLabelText('tempo da chamada').textContent

async function open() {
  const media = fakeMedia()
  const view = renderApp('/')
  await screen.findByRole('heading', { name: 'libere câmera e microfone' })
  return { ...view, ...media }
}

/** Câmera e microfone liberados, na fila. */
async function enterQueue() {
  const view = await open()
  press('Continuar')
  await screen.findByText('Procurando alguém…')
  return view
}

async function enterCall() {
  const view = await enterQueue()
  receiveMatch()
  await connectPeer()
  return view
}

function setVisibility(value: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value })
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
}

describe('F01 · permissão', () => {
  test('pede câmera e microfone na própria chamada, já ligada ao socket', async () => {
    await open()
    expect(screen.getByText('precisamos disso para abrir sua prévia e te conectar na chamada')).toBeTruthy()
    for (const text of ['Câmera', 'Microfone', 'sem liberar, a chamada não começa', 'Aguardando', 'ninguém ainda']) {
      expect(screen.getByText(text)).toBeTruthy()
    }
    expect(screen.getByRole('button', { name: 'Agora não' })).toBeTruthy()
    expect(clock()).toBe('00:00')
    expect(calls.signalings.length).toBeGreaterThan(0)
    expect(signaling().join).not.toHaveBeenCalled()
  })

  test('já liberados neste navegador: entra na fila sem a caixa', async () => {
    const { getUserMedia } = fakeMedia({ permission: 'granted' })
    renderApp('/')
    await screen.findByText('Procurando alguém…')
    expect(screen.queryByRole('heading', { name: 'libere câmera e microfone' })).toBeNull()
    expect(getUserMedia).toHaveBeenCalledTimes(1)
    expect(signaling().join).toHaveBeenCalledTimes(1)
  })

  test('"Agora não" avisa, não entra na fila e deixa chegar às configurações', async () => {
    const { router, getUserMedia } = await open()
    press('Agora não')
    expect(screen.getByText('Sem liberar, a chamada não começa')).toBeTruthy()
    expect(getUserMedia).not.toHaveBeenCalled()
    expect(signaling().join).not.toHaveBeenCalled()

    // o botão verde traz a caixa de volta
    press('voltar')
    expect(screen.getByRole('heading', { name: 'libere câmera e microfone' })).toBeTruthy()
    press('Agora não')
    press('configurações')
    await waitFor(() => expect(router.state.location.pathname).toBe('/conta'))
  })

  test('Continuar libera, entra na fila e abre a prévia', async () => {
    const { getUserMedia } = await enterQueue()
    expect(getUserMedia).toHaveBeenCalledTimes(1)
    expect(getUserMedia.mock.calls[0]?.[0]).toMatchObject({
      audio: true,
      video: { height: { ideal: 480 }, frameRate: { max: 24 } },
    })
    expect(signaling().join).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('heading', { name: 'libere câmera e microfone' })).toBeNull()
    expect(screen.getByText('você')).toBeTruthy()
  })

  test('RN-12: tocar no seu quadro aumenta; tocar de novo volta; arrastar não muda o tamanho', async () => {
    await enterCall()
    const pip = screen.getByRole('button', { name: /você: arraste/ })
    pip.setPointerCapture = () => {}
    expect(pip.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(pip)
    expect(pip.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(pip)
    expect(pip.getAttribute('aria-pressed')).toBe('false')

    fireEvent.pointerDown(pip, { clientX: 100, clientY: 100 })
    fireEvent.pointerMove(pip, { clientX: 40, clientY: 160 })
    fireEvent.pointerUp(pip)
    fireEvent.click(pip)
    expect(pip.getAttribute('aria-pressed')).toBe('false')
    // o toque seguinte volta a valer
    fireEvent.click(pip)
    expect(pip.getAttribute('aria-pressed')).toBe('true')
    // nada muda no vídeo enviado
    expect(peer().replaceVideoTrack).not.toHaveBeenCalled()
  })

  test('RN-13: o quadro muda de tamanho livremente e um toque volta ao original', async () => {
    await enterCall()
    const pip = screen.getByRole('button', { name: /você: arraste/ })
    pip.setPointerCapture = () => {}
    const sized = () => pip.style.getPropertyValue('--pip-width')

    // o jsdom não mede o quadro: vale o original de 81px do celular
    fireEvent.keyDown(pip, { key: '+' })
    expect(sized()).toBe('113px')
    expect(pip.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(pip, { key: '0' })
    expect(sized()).toBe('')
    expect(pip.getAttribute('aria-pressed')).toBe('false')

    const corner = pip.querySelector('[data-resize]') as Element
    fireEvent.pointerDown(corner, { pointerId: 1, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(pip, { pointerId: 1, clientX: 60, clientY: 110 })
    fireEvent.pointerUp(pip, { pointerId: 1 })
    fireEvent.click(pip)
    expect(sized()).toBe('221px')
    fireEvent.click(pip)
    expect(sized()).toBe('')
    expect(pip.getAttribute('aria-pressed')).toBe('false')
  })

  test('Permitir pede um aparelho de cada vez, sem repetir', async () => {
    const { getUserMedia } = await open()
    press('Permitir câmera')
    expect(await screen.findByRole('button', { name: 'Permitido' })).toBeTruthy()
    expect(signaling().join).not.toHaveBeenCalled()
    press('Continuar')
    await screen.findByText('Procurando alguém…')
    expect(getUserMedia.mock.calls.map(([constraints]) => [Boolean(constraints.video), constraints.audio])).toEqual([
      [true, false],
      [false, true],
    ])
  })

  test.each([
    ['NotAllowedError', 'Libere no ícone ao lado do endereço'],
    ['NotFoundError', 'Não achamos câmera ou microfone'],
  ])('%s: explica como liberar e não entra na fila', async (refuse, text) => {
    await open()
    fakeMedia({ refuse })
    press('Continuar')
    expect((await screen.findByRole('alert')).textContent).toContain(text)
    expect(signaling().join).not.toHaveBeenCalled()
  })
})

describe('F02 · chamada', () => {
  test('mostra o par, a cidade e o tempo', async () => {
    await enterQueue()
    receiveMatch()
    expect(screen.getByText('Ana Júlia')).toBeTruthy()
    expect(screen.getByText('Curitiba')).toBeTruthy()
    expect(screen.getByText('Conectando…')).toBeTruthy()
    expect(peer().options).toMatchObject({ role: 'offer', iceServers: [] })

    vi.useFakeTimers({ shouldAdvanceTime: true })
    await connectPeer()
    await waitFor(() => expect(signaling().confirm).toHaveBeenCalledWith('match-1', false))
    await act(() => vi.advanceTimersByTimeAsync(42_000))
    expect(clock()).toBe('00:42')
  })

  test('sinal só vai para o par atual', async () => {
    await enterCall()
    act(() => signaling().handlers.onSignal({ matchId: 'antigo', candidate: null }))
    expect(peer().receive).not.toHaveBeenCalled()
    act(() => signaling().handlers.onSignal({ matchId: 'match-1', candidate: null }))
    expect(peer().receive).toHaveBeenCalledTimes(1)
    act(() => peer().events.onSignal({ candidate: null }))
    expect(signaling().signal).toHaveBeenCalledWith('match-1', { candidate: null })
  })

  test('pular avisa e, com o fim do par, volta à fila sem reabrir a câmera', async () => {
    const { getUserMedia } = await enterCall()
    press('pular')
    expect(screen.getByText('Nova pessoa na chamada')).toBeTruthy()
    expect(signaling().skip).toHaveBeenCalledWith('match-1')

    endMatch('antigo')
    expect(screen.getByText('Ana Júlia')).toBeTruthy()
    endMatch()
    expect(screen.getByText('ninguém ainda')).toBeTruthy()
    expect(peer().close).toHaveBeenCalled()
    expect(signaling().join).toHaveBeenCalledTimes(2)
    receiveMatch({ matchId: 'match-2' })
    expect(calls.peers).toHaveLength(2)
    expect(getUserMedia).toHaveBeenCalledTimes(1)
  })

  test('desligar sai da fila e vira voltar', async () => {
    await enterCall()
    press('desligar')
    expect(signaling().stop).toHaveBeenCalledWith('match-1')
    expect(peer().close).toHaveBeenCalled()
    expect(screen.getByText('Você saiu da fila.')).toBeTruthy()
    expect(signaling().join).toHaveBeenCalledTimes(1)
    press('voltar')
    expect(signaling().join).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('button', { name: 'desligar' })).toBeTruthy()
  })

  test('par que chega depois de desligar é liberado', async () => {
    await enterQueue()
    press('desligar')
    expect(signaling().leave).toHaveBeenCalled()
    receiveMatch()
    expect(signaling().stop).toHaveBeenCalledWith('match-1')
    expect(calls.peers).toHaveLength(0)
  })

  test('câmera e mudo alternam as trilhas', async () => {
    const { tracks } = await enterCall()
    const enabled = () => tracks.map((track) => [track.kind, track.enabled])
    press('mudo')
    press('câmera')
    expect(enabled()).toEqual([['video', false], ['audio', false]])
    expect(screen.getByRole('button', { name: 'mudo' }).getAttribute('aria-pressed')).toBe('true')
    press('mudo')
    expect(enabled()).toEqual([['video', false], ['audio', true]])
  })

  test('inverter troca a face e manda a trilha nova ao par', async () => {
    const { getUserMedia, tracks } = await enterCall()
    const firstVideo = tracks.find((track) => track.kind === 'video')
    press('inverter')
    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(2))
    expect(getUserMedia.mock.calls[1]?.[0]).toMatchObject({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
    await waitFor(() => expect(peer().replaceVideoTrack).toHaveBeenCalledTimes(1))
    expect(firstVideo?.stop).toHaveBeenCalled()
    press('inverter')
    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(3))
    expect(getUserMedia.mock.calls[2]?.[0]).toMatchObject({
      video: { facingMode: { ideal: 'user' } },
    })
  })

  test('inverter sem câmera alternativa avisa e mantém a trilha', async () => {
    const { getUserMedia, tracks } = await enterCall()
    getUserMedia.mockRejectedValueOnce(new DOMException('sem traseira', 'OverconstrainedError'))
    press('inverter')
    await screen.findByText('Não deu para inverter a câmera')
    expect(peer().replaceVideoTrack).not.toHaveBeenCalled()
    expect(tracks.find((track) => track.kind === 'video')?.stop).not.toHaveBeenCalled()
  })

  test('configurações sem par encerra: fecha o socket e para as trilhas', async () => {
    const { router, tracks } = await enterQueue()
    press('configurações')
    await screen.findByRole('heading', { name: 'Configurações' })
    expect(router.state.location.pathname).toBe('/conta')
    expect(signaling().close).toHaveBeenCalled()
    for (const track of tracks) expect(track.stop).toHaveBeenCalled()
    expect(screen.queryByRole('link', { name: /em chamada/ })).toBeNull()
  })

  test('em disconnected, renegocia uma vez depois de 3 s', async () => {
    await enterCall()
    vi.useFakeTimers()
    act(() => peer().events.onState('disconnected'))
    act(() => void vi.advanceTimersByTime(RESTART_ICE_DELAY_MS - 1))
    expect(peer().restartIce).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    act(() => peer().events.onState('disconnected'))
    act(() => void vi.advanceTimersByTime(RESTART_ICE_DELAY_MS))
    expect(peer().restartIce).toHaveBeenCalledTimes(1)
    act(() => peer().events.onState('failed'))
    expect(signaling().skip).toHaveBeenCalledWith('match-1')
  })

  test('socket fora por 5 s encerra o par e volta à fila na reconexão', async () => {
    await enterCall()
    vi.useFakeTimers()
    signaling().drop()
    act(() => void vi.advanceTimersByTime(SOCKET_GRACE_MS - 1))
    expect(peer().close).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(peer().close).toHaveBeenCalled()
    expect(screen.getByText('Sem conexão. Tentando de novo…')).toBeTruthy()
    signaling().reconnect()
    expect(signaling().join).toHaveBeenCalledTimes(2)
  })

  test('socket de volta antes de 5 s mantém o par', async () => {
    await enterCall()
    vi.useFakeTimers()
    signaling().drop()
    signaling().reconnect()
    act(() => void vi.advanceTimersByTime(SOCKET_GRACE_MS))
    expect(peer().close).not.toHaveBeenCalled()
    expect(signaling().join).toHaveBeenCalledTimes(1)
  })

  test('aba oculta por 10 s sai da fila e volta quando a pessoa volta', async () => {
    await enterQueue()
    vi.useFakeTimers()
    setVisibility('hidden')
    act(() => void vi.advanceTimersByTime(HIDDEN_LEAVE_MS - 1))
    expect(signaling().leave).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(signaling().leave).toHaveBeenCalled()
    setVisibility('visible')
    expect(signaling().join).toHaveBeenCalledTimes(2)
  })

  test('segunda aba: esta para e avisa', async () => {
    await enterCall()
    act(() => signaling().handlers.onDisconnect('replaced'))
    expect(screen.getByText('O Random Call abriu em outra aba.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'voltar' })).toBeTruthy()
  })

  test('limite de trocas: avisa e espera a pessoa', async () => {
    await open()
    signaling().join.mockResolvedValueOnce('rate_limited')
    press('Continuar')
    expect(await screen.findByText(/Muitas trocas em pouco tempo/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'voltar' })).toBeTruthy()
  })

  test('desligado na API: esconde a entrada', async () => {
    await open()
    signaling().join.mockResolvedValueOnce('random_call_disabled')
    press('Continuar')
    expect(await screen.findByRole('heading', { name: 'Tela provisória.' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Random Call' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Início' })).toBeTruthy()
  })
})

describe('denúncia', () => {
  test('RN-15: o toque tira a foto e a confirmação mostra a foto, denunciar e cancelar', async () => {
    const frame = new Blob(['jpeg'], { type: 'image/jpeg' })
    vi.mocked(captureFrame).mockResolvedValueOnce(frame)
    const revoke = vi.fn()
    URL.createObjectURL = () => 'blob:foto'
    URL.revokeObjectURL = revoke
    await enterCall()
    press('denunciar')
    expect(playShutter).toHaveBeenCalledOnce()
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('img', { name: /foto da pessoa/ }).getAttribute('src')).toBe('blob:foto')
    expect(within(dialog).getByRole('button', { name: 'denunciar' })).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'cancelar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(revoke).toHaveBeenCalledWith('blob:foto')
  })

  test('confirma, envia o par na própria chamada e avisa', async () => {
    const sent: Record<string, unknown>[] = []
    server.use(
      http.post('*/v1/random-call/reports', async ({ request }) => {
        sent.push(Object.fromEntries(await request.formData()))
        return HttpResponse.json({ id: 'denuncia-1' }, { status: 201 })
      }),
    )
    await enterCall()
    press('denunciar')
    const dialog = await screen.findByRole('dialog')
    expect(sent).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: 'denunciar' }))
    expect(await screen.findByText('Denúncia enviada')).toBeTruthy()
    expect(sent).toEqual([{ matchId: 'match-1', reason: REPORT_REASON }])
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('falha mantém a confirmação aberta; o par que sai não troca o alvo', async () => {
    server.use(http.post('*/v1/random-call/reports', () => problem(500, 'internal_error')))
    await enterCall()
    press('denunciar')
    const dialog = await screen.findByRole('dialog')
    endMatch()
    fireEvent.click(within(dialog).getByRole('button', { name: 'denunciar' }))
    expect((await within(dialog).findByRole('alert')).textContent).toContain('Não deu para enviar')
  })
})

describe('F03 e F04 · mensagens no computador', () => {
  const write = (text: string) => {
    fireEvent.change(screen.getByRole('textbox', { name: 'Mensagem' }), { target: { value: text } })
    press('Enviar')
  }

  test('antes de liberar, só a caixa no palco e a conversa apagada', async () => {
    asDesktop()
    await open()
    expect(screen.queryByRole('group', { name: 'controles da chamada' })).toBeNull()
    expect(screen.queryByText('você')).toBeNull()
    expect(screen.getByText('as mensagens aparecem aqui depois de liberar')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'conversa da chamada' }).hasAttribute('inert')).toBe(true)
    // RN-17: o menu fica oculto até os três traços
    expect(screen.queryByRole('navigation', { name: 'principal' })).toBeNull()
    press('abrir menu')
    expect(screen.getByRole('link', { name: 'Random Call' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Configurações' })).toBeTruthy()
    for (const name of ['Random Like', 'Feed', 'Shorts', 'Lives', 'Explorar', 'Direct', 'Criar']) {
      expect(screen.queryByRole('link', { name })).toBeNull()
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
  })

  test('conversa na chamada, com a barra Pular, Stop e Denunciar', async () => {
    asDesktop()
    await enterCall()
    expect(screen.getByText('As mensagens ficam só nesta chamada.')).toBeTruthy()
    for (const name of ['Pular', 'Stop', 'Denunciar']) expect(screen.getByRole('button', { name })).toBeTruthy()

    receiveMessage('oi')
    expect(screen.getByRole('textbox', { name: 'Mensagem' }).getAttribute('placeholder')).toBe('escrever…')
    write('  e aí  ')

    const log = screen.getByRole('log', { name: 'mensagens' })
    expect(within(log).getByText('oi')).toBeTruthy()
    expect(within(log).getByText('e aí')).toBeTruthy()
    expect(peer().send).toHaveBeenCalledWith('e aí')
    expect(screen.getByText('O vídeo da ligação não fica salvo na conversa.')).toBeTruthy()
    expect(screen.getByText('A mensagem fica nesta chamada. A ligação continua.')).toBeTruthy()
    expect((screen.getByRole('textbox', { name: 'Mensagem' }) as HTMLInputElement).value).toBe('')
    expect(peer().close).not.toHaveBeenCalled()
  })

  test('texto puro, até 500 caracteres, sem áudio nem emoji', async () => {
    asDesktop()
    await enterCall()
    receiveMessage('<img src=x onerror=alert(1)>')
    expect(screen.getByRole('log').querySelector('img')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Mensagem' }).getAttribute('maxlength')).toBe('500')
    expect(screen.queryByRole('button', { name: /áudio|emoji/i })).toBeNull()
  })

  test('as mensagens acabam com o par', async () => {
    asDesktop()
    await enterCall()
    receiveMessage('oi')
    endMatch()
    expect(screen.queryByText('oi')).toBeNull()
    expect(localStorage.getItem('oi')).toBeNull()
  })

  test('Stop vira Voltar', async () => {
    asDesktop()
    await enterCall()
    press('Stop')
    press('Voltar')
    expect(signaling().join).toHaveBeenCalledTimes(2)
  })
})

describe('F05 · menu do +', () => {
  test('abre Foto, o + vira fechar e a foto avisa onde continua', async () => {
    await enterCall()
    press('Menu')
    expect(screen.getByRole('button', { name: 'Fechar' }).getAttribute('aria-expanded')).toBe('true')
    press('Foto')
    expect(screen.getByText('A foto continua no épico de fotos do Direct.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Foto' })).toBeNull()
  })

  test('no celular a caixa não oferece áudio nem emoji', async () => {
    await enterCall()
    expect(screen.queryByRole('button', { name: /áudio|emoji/i })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Mensagem' }).getAttribute('placeholder')).toBe('mensagem')
  })
})

describe('RN-16 e RN-17 · conta e menu no topo', () => {
  test('a conta fica fora da coluna de controles', async () => {
    await enterCall()
    const controls = screen.getByRole('group', { name: 'controles da chamada' })
    expect(within(controls).queryByRole('button', { name: 'configurações' })).toBeNull()
    expect(screen.getByRole('button', { name: 'configurações' })).toBeTruthy()
  })

  test('no celular não há menu', async () => {
    await enterCall()
    expect(screen.queryByRole('button', { name: 'abrir menu' })).toBeNull()
    expect(screen.queryByRole('navigation', { name: 'principal' })).toBeNull()
  })

  test('no computador, os três traços abrem e fecham o menu', async () => {
    asDesktop()
    await enterCall()
    press('abrir menu')
    expect(screen.getByRole('navigation', { name: 'principal' })).toBeTruthy()
    press('fechar menu')
    expect(screen.queryByRole('navigation', { name: 'principal' })).toBeNull()
  })

  test('um item do menu fecha a gaveta e a chamada continua', async () => {
    asDesktop()
    const { router } = await enterCall()
    press('abrir menu')
    fireEvent.click(screen.getByRole('link', { name: 'Configurações' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/conta'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(signaling().close).not.toHaveBeenCalled()
  })
})

describe('RN-18 · aviso de rosto', () => {
  const NO_FACE = 'Coloque o rosto na câmera. Sem rosto, seu vídeo fica preto.'

  test('aparece com o vídeo preto e some quando o rosto volta', async () => {
    await enterCall()
    expect(screen.queryByText(NO_FACE)).toBeNull()
    faceWatch().see(false)
    expect((await screen.findByRole('alert')).textContent).toBe(NO_FACE)
    faceWatch().see(true)
    await waitFor(() => expect(screen.queryByText(NO_FACE)).toBeNull())
  })

  test('vale também na fila, antes do par', async () => {
    await enterQueue()
    faceWatch().see(false)
    expect(await screen.findByText(NO_FACE)).toBeTruthy()
  })

  test('com a câmera desligada pela pessoa, não aparece', async () => {
    await enterCall()
    faceWatch().see(false)
    await screen.findByText(NO_FACE)
    press('câmera')
    await waitFor(() => expect(screen.queryByText(NO_FACE)).toBeNull())
  })
})

describe('RN-11 · Conta durante a chamada', () => {
  const openSettings = async () => {
    press('configurações')
    await screen.findByRole('heading', { name: 'Configurações' })
  }

  test('a Conta cobre a chamada: socket, par, câmera e mensagens continuam', async () => {
    const view = await enterCall()
    receiveMessage('oi')
    await openSettings()
    expect(view.router.state.location.pathname).toBe('/conta')
    expect(signaling().close).not.toHaveBeenCalled()
    expect(peer().close).not.toHaveBeenCalled()
    for (const track of view.tracks) expect(track.stop).not.toHaveBeenCalled()
    expect(screen.getByRole('region', { name: 'chamada' }).closest('[inert]')).toBeTruthy()
    expect(document.activeElement?.textContent).toBe('Configurações')

    receiveMessage('ainda aqui')
    fireEvent.click(screen.getByRole('link', { name: /em chamada/ }))
    await screen.findByText('ainda aqui')
    await waitFor(() => expect(view.router.state.location.pathname).toBe('/'))
    expect(screen.getByRole('region', { name: 'chamada' }).closest('[inert]')).toBeNull()
    expect(screen.getByText('oi')).toBeTruthy()
    expect(signaling().join).toHaveBeenCalledTimes(1)
    expect(calls.signalings).toHaveLength(1)
    expect(view.getUserMedia).toHaveBeenCalledTimes(1)
    expect(document.title).toContain('Random Call')
  })

  test('se o par acaba com a Conta aberta, a chamada se encerra sem voltar à fila', async () => {
    const { tracks } = await enterCall()
    await openSettings()
    endMatch()
    await waitFor(() => expect(signaling().close).toHaveBeenCalled())
    expect(signaling().join).toHaveBeenCalledTimes(1)
    for (const track of tracks) expect(track.stop).toHaveBeenCalled()
    expect(screen.queryByRole('link', { name: /em chamada/ })).toBeNull()
  })

  test('sair da conta encerra a chamada', async () => {
    server.use(http.delete('*/v1/sessions/current', () => noContent()))
    const { router, tracks } = await enterCall()
    await openSettings()
    await act(() => router.navigate('/conta/sair'))
    fireEvent.click(await screen.findByRole('button', { name: 'Sair deste aparelho' }))
    await waitFor(() => expect(signaling().close).toHaveBeenCalled())
    expect(peer().close).toHaveBeenCalled()
    for (const track of tracks) expect(track.stop).toHaveBeenCalled()
  })
})

describe('EP03 · Pessoas próximas', () => {
  const choose = (name: string) => press(name)
  const lastJoin = () => (signaling().join.mock.calls as unknown[][]).at(-1)?.[0]
  const NEARBY = { mode: 'nearby', lat: -25.4284, lng: -49.2733 }

  test('só pede a localização ao entrar no modo, e entra na fila com ela', async () => {
    const location = fakeLocation()
    await enterQueue()
    expect(location.getCurrentPosition).not.toHaveBeenCalled()
    expect(lastJoin()).toBeUndefined()

    choose('Pessoas próximas')
    await screen.findByText('Procurando alguém por perto…')
    expect(signaling().leave).toHaveBeenCalled()
    await waitFor(() => expect(lastJoin()).toEqual(NEARBY))
    expect(screen.getByRole('button', { name: 'Pessoas próximas' }).getAttribute('aria-pressed')).toBe('true')
  })

  test('sem permissão, mostra como liberar e não entra na fila', async () => {
    const location = fakeLocation({ code: 1 })
    await enterQueue()
    choose('Pessoas próximas')
    expect((await screen.findByRole('alert')).textContent).toContain('Localização bloqueada')
    expect(signaling().join).toHaveBeenCalledTimes(1)

    location.answer = { lat: -25.4284, lng: -49.2733 }
    press('Tentar de novo')
    await waitFor(() => expect(lastJoin()).toEqual(NEARBY))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('EP03 RN-10: no iPhone, mostra os passos dos Ajustes e recarrega no mesmo modo', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)')
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    fakeLocation({ code: 1 })
    await enterQueue()
    choose('Pessoas próximas')
    expect((await screen.findByRole('alert')).textContent).toContain('Localização bloqueada')
    expect(screen.getByText(/Serviços de Localização/)).toBeTruthy()
    expect(screen.queryByText(/ícone ao lado do endereço/)).toBeNull()
    press('Recarregar')
    expect(reload).toHaveBeenCalledOnce()
    expect(sessionStorage.getItem('clozzy:modo-da-chamada')).toBe('nearby')
    sessionStorage.clear()
    vi.unstubAllGlobals()
    vi.stubGlobal('MediaStream', FakeMediaStream)
    vi.restoreAllMocks()
  })

  test.each([2, 3] as const)('GPS sem resposta (código %i): mensagem e saída para o Random Call', async (code) => {
    fakeLocation({ code })
    await enterQueue()
    choose('Pessoas próximas')
    expect((await screen.findByRole('alert')).textContent).toContain('Não deu para achar sua localização')
    press('Voltar ao Random Call')
    await screen.findByText('Procurando alguém…')
    expect(lastJoin()).toBeUndefined()
    expect(signaling().join).toHaveBeenCalledTimes(2)
  })

  test('na fila, renova a posição a cada 60 s; com par, não', async () => {
    const location = fakeLocation()
    await enterQueue()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    choose('Pessoas próximas')
    await waitFor(() => expect(lastJoin()).toEqual(NEARBY))

    location.answer = { lat: -25.5, lng: -49.3 }
    await act(() => vi.advanceTimersByTimeAsync(LOCATION_REFRESH_MS))
    expect(lastJoin()).toEqual({ mode: 'nearby', lat: -25.5, lng: -49.3, refresh: true })

    const joins = signaling().join.mock.calls.length
    receiveMatch({ distanceM: 800 })
    location.answer = { lat: -25.6, lng: -49.4 }
    await act(() => vi.advanceTimersByTimeAsync(LOCATION_REFRESH_MS))
    expect(signaling().join).toHaveBeenCalledTimes(joins)
    // o próximo par usa a posição mais nova
    endMatch()
    expect(lastJoin()).toEqual({ mode: 'nearby', lat: -25.6, lng: -49.4 })
  })

  test.each([
    [0, 'Curitiba · perto'],
    [800, 'Curitiba · 800 m'],
    [1_200, 'Curitiba · 1,2 km'],
  ])('o cabeçalho mostra a distância %i como "%s"', async (distanceM, text) => {
    fakeLocation()
    await enterQueue()
    choose('Pessoas próximas')
    await waitFor(() => expect(lastJoin()).toEqual(NEARBY))
    receiveMatch({ distanceM })
    expect(screen.getByText(text)).toBeTruthy()
  })

  test('trocar de modo encerra o par; o par atrasado da outra fila é recusado', async () => {
    fakeLocation()
    await enterCall()
    choose('Pessoas próximas')
    expect(signaling().stop).toHaveBeenCalledWith('match-1')
    expect(peer().close).toHaveBeenCalled()
    await waitFor(() => expect(lastJoin()).toEqual(NEARBY))
    receiveMatch({ matchId: 'atrasado' })
    expect(signaling().stop).toHaveBeenCalledWith('atrasado')
    expect(calls.peers).toHaveLength(1)
  })

  test('desligado na API: a entrada some e volta o Random Call', async () => {
    fakeLocation()
    await enterQueue()
    signaling().join.mockResolvedValueOnce('nearby_disabled')
    choose('Pessoas próximas')
    await screen.findByText('Procurando alguém…')
    expect(screen.queryByRole('group', { name: 'quem encontrar' })).toBeNull()
    await waitFor(() => expect(lastJoin()).toBeUndefined())
  })
})

describe('EP04 · gate de rosto na chamada', () => {
  const peerStream = () => (peer().options as { stream: MediaStream }).stream

  test('sem rosto o par recebe o preto; com rosto volta a câmera, sem novo getUserMedia', async () => {
    const { getUserMedia, tracks } = await enterCall()
    const camera = tracks.find((track) => track.kind === 'video')
    faceWatch().see(false)
    await waitFor(() => expect(peer().replaceVideoTrack).toHaveBeenLastCalledWith(calls.covers[0]?.track))
    faceWatch().see(true)
    await waitFor(() => expect(peer().replaceVideoTrack).toHaveBeenLastCalledWith(camera))
    expect(calls.covers[0]?.stop).toHaveBeenCalled()
    expect(getUserMedia).toHaveBeenCalledTimes(1)
    // o áudio não muda
    expect(tracks.find((track) => track.kind === 'audio')?.enabled).toBe(true)
  })

  test('o par que chega sem rosto na imagem nunca recebe a câmera', async () => {
    await enterQueue()
    faceWatch().see(false)
    receiveMatch()
    expect(peerStream().getVideoTracks()).toEqual([calls.covers[0]?.track])
    expect(peerStream().getAudioTracks()).toHaveLength(1)
    expect(peer().replaceVideoTrack).not.toHaveBeenCalled()
  })

  test('inverter com o vídeo preto não mostra a câmera nova', async () => {
    const { getUserMedia } = await enterCall()
    faceWatch().see(false)
    await waitFor(() => expect(peer().replaceVideoTrack).toHaveBeenCalledTimes(1))
    press('inverter')
    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(faceWatch().wasPresent).toBe(false))
    for (const [track] of peer().replaceVideoTrack.mock.calls as unknown[][]) {
      expect(calls.covers.map((cover) => cover.track)).toContain(track)
    }
  })

  test('câmera desligada: o detector para', async () => {
    const { tracks } = await enterCall()
    const watch = faceWatch()
    press('câmera')
    expect(watch.stop).toHaveBeenCalled()
    expect(calls.faces).toHaveLength(1)
    expect(tracks.find((track) => track.kind === 'video')?.enabled).toBe(false)
  })

  test('detector com falha: vídeo real e a chamada segue', async () => {
    await enterCall()
    faceWatch().see(null)
    expect(peer().replaceVideoTrack).not.toHaveBeenCalled()
    expect(peer().close).not.toHaveBeenCalled()
  })
})

describe('EP05 · Curtir', () => {
  const liked = (matchId = 'match-1') =>
    act(() => signaling().handlers.onLiked({ matchId, fromPublicId: 'conta-do-par' }))
  const mutual = () => act(() => signaling().handlers.onMutualLike({ matchId: 'match-1' }))

  async function enterLikable() {
    await enterQueue()
    receiveMatch({ likeEnabled: true })
    await connectPeer()
  }

  test('o botão só aparece com par e com a API aceitando', async () => {
    await enterQueue()
    expect(screen.queryByRole('button', { name: 'curtir' })).toBeNull()
    receiveMatch()
    expect(screen.queryByRole('button', { name: 'curtir' })).toBeNull()
    endMatch()
    receiveMatch({ matchId: 'match-2', likeEnabled: true })
    expect(screen.getByRole('button', { name: 'curtir' })).toBeTruthy()
  })

  test('um toque envia a curtida e marca o botão, sem mexer na chamada', async () => {
    await enterLikable()
    press('curtir')
    await waitFor(() => expect(screen.getByRole('button', { name: 'curtir' }).getAttribute('aria-pressed')).toBe('true'))
    expect(signaling().like).toHaveBeenCalledWith('match-1')
    expect(peer().close).not.toHaveBeenCalled()
  })

  test('o par curte, depois os dois: o aviso mútuo aparece e acaba com o par', async () => {
    await enterLikable()
    liked('antigo')
    expect(screen.queryByTestId('coracao')).toBeNull()
    liked()
    expect(screen.getByTestId('coracao')).toBeTruthy()
    expect(screen.getByText('Ana Júlia curtiu você')).toBeTruthy()
    mutual()
    expect(screen.getByText('Vocês se curtiram')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'desligar' })).toBeTruthy()
    endMatch()
    expect(screen.queryByText('Vocês se curtiram')).toBeNull()
    receiveMatch({ ...found({ matchId: 'match-2' }), likeEnabled: true })
    expect(screen.getByRole('button', { name: 'curtir' }).getAttribute('aria-pressed')).toBe('false')
  })

  test.each([
    ['rate_limited', 'Muitos toques. Espere um instante.'],
    ['timeout', 'Não deu para curtir. Tente de novo.'],
  ] as const)('%s avisa e não marca', async (code, text) => {
    await enterLikable()
    signaling().like.mockResolvedValueOnce(code)
    press('curtir')
    expect(await screen.findByText(text)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'curtir' }).getAttribute('aria-pressed')).toBe('false')
  })

  test('like_disabled esconde o botão', async () => {
    await enterLikable()
    signaling().like.mockResolvedValueOnce('like_disabled')
    press('curtir')
    await waitFor(() => expect(screen.queryByRole('button', { name: 'curtir' })).toBeNull())
  })

  test('no computador, Curtir entra na barra', async () => {
    asDesktop()
    await enterLikable()
    expect(screen.getByRole('button', { name: 'Curtir' })).toBeTruthy()
  })
})
