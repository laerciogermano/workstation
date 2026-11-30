import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  calls,
  connectPeer,
  endMatch,
  fakeMedia,
  peer,
  receiveMatch,
  receiveMessage,
  signaling,
} from '@/test/call'
import { renderApp } from '@/test/render'
import { problem, server } from '@/test/server'
import { HIDDEN_LEAVE_MS, REPORT_REASON, RESTART_ICE_DELAY_MS, SOCKET_GRACE_MS } from './useRandomCall'

let phoneQuery: typeof window.matchMedia
beforeEach(() => (phoneQuery = window.matchMedia))
afterEach(() => {
  vi.useRealTimers()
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

  test('configurações sai da tela, fecha o socket e para as trilhas', async () => {
    const { router, tracks } = await enterCall()
    press('configurações')
    await screen.findByRole('heading', { name: 'Configurações' })
    expect(router.state.location.pathname).toBe('/conta')
    expect(signaling().close).toHaveBeenCalled()
    expect(peer().close).toHaveBeenCalled()
    for (const track of tracks) expect(track.stop).toHaveBeenCalled()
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
