import type { AddressInfo } from 'node:net'
import { io, type Socket } from 'socket.io-client'
import type { Ack, CallLiked, CallMutualLike, MatchEnded, MatchFound } from '../../src/random-call/events.js'
import type { SignalPayload } from '../../src/random-call/signal-payload.js'
import type { Api } from './api.js'

type Events = {
  'match.found': MatchFound
  'match.ended': MatchEnded
  signal: SignalPayload
  'call.liked': CallLiked
  'call.mutual_like': CallMutualLike
  disconnect: string
}

const WAIT_MS = 12_000

/** Cliente de sinalização: guarda o que chega, na ordem. */
export class CallClient {
  private readonly inbox: { event: string; data: unknown }[] = []
  private readonly waiters = new Set<() => void>()

  private constructor(readonly socket: Socket) {
    const keep = (event: string, data: unknown) => {
      this.inbox.push({ event, data })
      this.waiters.forEach((notify) => notify())
    }
    socket.onAny(keep)
    socket.on('disconnect', (reason) => keep('disconnect', reason))
  }

  /** Resolve quando o handshake é aceito; rejeita com o `code` da recusa. */
  static open(api: Api, auth: object, options: { query?: Record<string, string>; headers?: Record<string, string> } = {}) {
    const { port } = api.app.getHttpServer().address() as AddressInfo
    const socket = io(`http://127.0.0.1:${port}`, {
      transports: ['websocket'],
      auth,
      query: options.query,
      extraHeaders: options.headers,
      reconnection: false,
      forceNew: true,
    })
    const client = new CallClient(socket)
    return new Promise<CallClient>((resolve, reject) => {
      socket.once('connect', () => resolve(client))
      socket.once('connect_error', (error: Error & { data?: { code?: string } }) => {
        reject(new Error(error.data?.code ?? error.message))
      })
    })
  }

  send(event: string, body?: unknown): Promise<Ack> {
    const request = this.socket.timeout(WAIT_MS)
    return (body === undefined ? request.emitWithAck(event) : request.emitWithAck(event, body)) as Promise<Ack>
  }

  join(body?: object) {
    return this.send('queue.join', body)
  }

  /** Próximo evento desse nome (consome). */
  next<E extends keyof Events>(event: E, timeout = WAIT_MS): Promise<Events[E]> {
    return new Promise((resolve, reject) => {
      const take = () => {
        const index = this.inbox.findIndex((entry) => entry.event === event)
        if (index < 0) return
        clearTimeout(timer)
        this.waiters.delete(take)
        resolve(this.inbox.splice(index, 1)[0]?.data as Events[E])
      }
      const timer = setTimeout(() => {
        this.waiters.delete(take)
        reject(new Error(`sem ${event} em ${timeout} ms`))
      }, timeout)
      this.waiters.add(take)
      take()
    })
  }

  received(event: keyof Events): boolean {
    return this.inbox.some((entry) => entry.event === event)
  }

  close() {
    this.socket.disconnect()
  }
}

/** Relógio do teste: anda junto com o real e salta quando o cenário pede. */
export function jumpClock() {
  let offset = 0
  return {
    now: () => Date.now() + offset,
    jump: (ms: number) => {
      offset += ms
    },
  }
}
