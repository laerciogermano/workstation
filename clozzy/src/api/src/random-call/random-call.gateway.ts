import { Logger, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  type OnGatewayConnection,
  type OnGatewayInit,
} from '@nestjs/websockets'
import type { Server } from 'socket.io'
import { AccountsService } from '../accounts/accounts.service.js'
import { SessionAuthenticator } from '../auth/session-authenticator.js'
import type { Env } from '../common/env.js'
import { Clock } from './clock.js'
import type { Ack, AckError, CallSocket, Client } from './events.js'
import { IceService } from './ice.service.js'
import { parseJoinRequest } from './join-request.js'
import { JoinLimiter } from './join-limiter.js'
import { LikeLimiter } from './like-limiter.js'
import { MatchRegistry, partnerOf, type EndReason, type Match } from './match-registry.js'
import { MatchmakingService, TICK_MS } from './matchmaking.service.js'
import { ReportsService } from './reports.service.js'
import { matchIdOf, parseSignal, SIGNAL_MAX_BYTES } from './signal-payload.js'

/** a URL assinada da foto vale 1 h: renova antes de entregar ao par */
export const PROFILE_TTL_MS = 30 * 60_000
const PLACE_MAX_LENGTH = 60

const ok: Ack = {}
const fail = (code: AckError): Ack => ({ code })

/** Rejeição do handshake: o código vai em `connect_error.data`. */
const refusal = (code: string) => Object.assign(new Error(code), { data: { code } })

/**
 * Sinalização do Random Call: autentica, limita e repassa SDP/ICE.
 * Não guarda o texto do chat e não escreve SDP, candidato nem token no log.
 */
@WebSocketGateway({ transports: ['websocket'], serveClient: false, maxHttpBufferSize: 2 * SIGNAL_MAX_BYTES })
export class RandomCallGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
  private readonly logger = new Logger(RandomCallGateway.name)
  /** uma conexão por conta: a nova fica, a antiga cai */
  private readonly sockets = new Map<string, CallSocket>()
  private ticker: NodeJS.Timeout | undefined

  constructor(
    private readonly authenticator: SessionAuthenticator,
    private readonly accounts: AccountsService,
    private readonly reports: ReportsService,
    private readonly matchmaking: MatchmakingService,
    private readonly registry: MatchRegistry,
    private readonly ice: IceService,
    private readonly limiter: JoinLimiter,
    private readonly likeLimiter: LikeLimiter,
    private readonly config: ConfigService<Env, true>,
    private readonly clock: Clock,
  ) {}

  afterInit(server: Server): void {
    // sessão, perfil e exclusões são lidos uma vez, antes de qualquer evento
    server.use((socket, next) => {
      this.prepare(socket as CallSocket).then(
        () => next(),
        (error: Error & { data?: unknown }) => {
          if (error.data) return next(error)
          this.logger.error(error.stack)
          next(refusal('internal_error'))
        },
      )
    })
    this.registry.subscribe({
      matched: (match) => this.announce(match),
      ended: (match, reason, recipients) => this.notifyEnd(match, reason, recipients),
    })
    this.ticker = setInterval(() => this.tick(), TICK_MS).unref()
  }

  handleConnection(socket: CallSocket): void {
    const { accountId } = socket.data.client
    const previous = this.sockets.get(accountId)
    this.sockets.set(accountId, socket)
    socket.on('disconnect', (reason) => this.release(socket, reason))
    if (!previous) {
      this.registry.cancelDrop(accountId)
      return
    }
    // segunda aba: a antiga sai da fila e da chamada
    this.matchmaking.leave(accountId)
    this.endCallOf(accountId)
    previous.disconnect(true)
  }

  onModuleDestroy(): void {
    clearInterval(this.ticker)
  }

  @SubscribeMessage('queue.join')
  async joinQueue(@ConnectedSocket() socket: CallSocket, @MessageBody() body: unknown): Promise<Ack> {
    const { client } = socket.data
    if (!this.config.get('RANDOM_CALL_ENABLED', { infer: true })) return fail('random_call_disabled')
    const wanted = parseJoinRequest(body)
    if (!wanted) return fail('validation_error')
    if (wanted.mode === 'nearby' && !this.config.get('NEARBY_CALL_ENABLED', { infer: true })) {
      return fail('nearby_disabled')
    }
    if (!this.limiter.allow(client.accountId)) return fail('rate_limited')
    // posição nova de quem espera: se o par já se formou, nada muda
    if (wanted.mode === 'nearby' && wanted.isRefresh) {
      this.matchmaking.move(client.accountId, wanted.position)
      return ok
    }

    const request = ++client.queueRequest
    if (this.clock.now() - client.loadedAt > PROFILE_TTL_MS) {
      try {
        await this.loadPeer(client)
      } catch (error) {
        this.logger.warn(`perfil não recarregado: ${error instanceof Error ? error.message : String(error)}`)
        return fail('unauthorized')
      }
    }
    // saiu, parou ou caiu enquanto o perfil era lido
    if (request !== client.queueRequest || this.sockets.get(client.accountId) !== socket) return ok

    // quem pede fila já não está no par anterior
    this.endCallOf(client.accountId)
    this.matchmaking.join({
      id: client.accountId,
      region: client.region,
      excluded: client.excluded,
      position: wanted.mode === 'nearby' ? wanted.position : undefined,
    })
    return ok
  }

  @SubscribeMessage('queue.leave')
  leaveQueue(@ConnectedSocket() socket: CallSocket): Ack {
    const { client } = socket.data
    client.queueRequest++
    this.matchmaking.leave(client.accountId)
    return ok
  }

  @SubscribeMessage('signal')
  relaySignal(@ConnectedSocket() socket: CallSocket, @MessageBody() body: unknown): Ack {
    const signal = parseSignal(body)
    if (!signal) return fail('validation_error')
    const { accountId } = socket.data.client
    const match = this.registry.activeOf(accountId)
    if (match?.id !== signal.matchId) return fail('not_in_call')
    this.sockets.get(partnerOf(match, accountId))?.emit('signal', signal)
    return ok
  }

  @SubscribeMessage('call.connected')
  confirmCall(@ConnectedSocket() socket: CallSocket, @MessageBody() body: unknown): Ack {
    const matchId = matchIdOf(body)
    if (!matchId) return fail('validation_error')
    const { accountId } = socket.data.client
    const match = this.registry.activeOf(accountId)
    if (match?.id !== matchId) return fail('not_in_call')
    if (this.registry.confirmConnected(matchId, accountId)) {
      const relay = (body as { relay?: unknown }).relay === true
      this.logger.log({ event: 'call.connected', matchId, relay, ms: this.clock.now() - match.createdAt })
    }
    return ok
  }

  @SubscribeMessage('call.skip')
  skipCall(@ConnectedSocket() socket: CallSocket, @MessageBody() body: unknown): Ack {
    return this.leaveCall(socket, body, 'skipped')
  }

  @SubscribeMessage('call.stop')
  stopCall(@ConnectedSocket() socket: CallSocket, @MessageBody() body: unknown): Ack {
    const { client } = socket.data
    client.queueRequest++
    this.matchmaking.leave(client.accountId)
    return this.leaveCall(socket, body, 'stopped')
  }

  @SubscribeMessage('call.like')
  likeCall(@ConnectedSocket() socket: CallSocket, @MessageBody() body: unknown): Ack {
    if (!this.config.get('CALL_LIKE_ENABLED', { infer: true })) return fail('like_disabled')
    const matchId = matchIdOf(body)
    if (!matchId) return fail('validation_error')
    const { accountId, publicId } = socket.data.client
    const match = this.registry.activeOf(accountId)
    if (match?.id !== matchId) return fail('not_in_call')
    if (!this.likeLimiter.allow(accountId)) return fail('rate_limited')
    const result = this.registry.like(matchId, accountId)
    if (result === 'not_in_call' || result === 'already_liked') return fail(result)

    const partner = this.sockets.get(partnerOf(match, accountId))
    // o par conhece só a conta pública
    partner?.emit('call.liked', { matchId, fromPublicId: publicId })
    if (result === 'mutual') {
      for (const target of [socket, partner]) target?.emit('call.mutual_like', { matchId })
    }
    this.logger.log({ event: 'call.liked', matchId, accountId, mutual: result === 'mutual' })
    return ok
  }

  private leaveCall(socket: CallSocket, body: unknown, reason: 'skipped' | 'stopped'): Ack {
    const matchId = matchIdOf(body)
    if (!matchId) return fail('validation_error')
    const { accountId } = socket.data.client
    if (this.registry.activeOf(accountId)?.id !== matchId) return fail('not_in_call')
    // pular avisa os dois; parar avisa só quem ficou
    this.registry.end(matchId, reason, { silent: reason === 'stopped' ? accountId : undefined })
    return ok
  }

  private async prepare(socket: CallSocket): Promise<void> {
    const { token } = socket.handshake.auth as { token?: unknown }
    const auth = await this.authenticator.authenticate(typeof token === 'string' ? token : undefined)
    if (!auth) throw refusal('unauthorized')

    const client: Client = {
      accountId: auth.accountId,
      publicId: '',
      peer: { name: '' },
      loadedAt: 0,
      region: this.geoHeader(socket, 'x-geo-region') ?? '',
      excluded: new Set(),
      queueRequest: 0,
    }
    const [, excluded] = await Promise.all([
      this.loadPeer(client, this.geoHeader(socket, 'x-geo-city')),
      this.reports.excludedFor(auth.accountId),
    ])
    client.excluded = excluded
    socket.data.client = client
  }

  private async loadPeer(client: Client, city = client.peer.city): Promise<void> {
    const account = await this.accounts.getDto(client.accountId)
    client.publicId = account.id
    client.peer = { name: account.displayName ?? account.handle ?? '', city, avatarUrl: account.avatar?.url }
    client.loadedAt = this.clock.now()
  }

  /** Região e cidade vêm do proxy (GeoIP). Sem proxy confiável, o cabeçalho é ignorado. */
  private geoHeader(socket: CallSocket, name: string): string | undefined {
    if (!this.config.get('TRUST_PROXY', { infer: true })) return undefined
    const value = socket.handshake.headers[name]
    if (typeof value !== 'string' || value === '') return undefined
    // o proxy envia UTF-8; o Node lê cabeçalho como latin1
    return Buffer.from(value, 'latin1').toString('utf8').slice(0, PLACE_MAX_LENGTH)
  }

  private release(socket: CallSocket, reason: string): void {
    const { accountId } = socket.data.client
    if (this.sockets.get(accountId) !== socket) return
    this.sockets.delete(accountId)
    socket.data.client.queueRequest++
    this.matchmaking.leave(accountId)
    // saída de propósito encerra na hora; queda de rede espera a volta
    if (reason === 'client namespace disconnect') this.endCallOf(accountId)
    else this.registry.dropAfterGrace(accountId)
  }

  private endCallOf(accountId: string): void {
    const match = this.registry.activeOf(accountId)
    if (match) this.registry.end(match.id, 'disconnected', { silent: accountId })
  }

  private announce(match: Match): void {
    const offer = this.sockets.get(match.offerAccountId)
    const answer = this.sockets.get(match.answerAccountId)
    if (!offer || !answer) {
      this.registry.end(match.id, 'disconnected')
      return
    }
    const send = (socket: CallSocket, role: 'offer' | 'answer', other: CallSocket) =>
      socket.emit('match.found', {
        matchId: match.id,
        role,
        peer: other.data.client.peer,
        ...(match.nearby && { distanceM: match.nearby.distanceM }),
        ...(this.config.get('CALL_LIKE_ENABLED', { infer: true }) && { likeEnabled: true as const }),
        ...this.ice.configFor(socket.data.client.publicId),
      })
    send(offer, 'offer', answer)
    send(answer, 'answer', offer)
    // nunca a posição: só a espera, o raio e a distância arredondada
    this.logger.log({ event: 'match.found', matchId: match.id, waiting: this.matchmaking.size, ...match.nearby })
  }

  private notifyEnd(match: Match, reason: EndReason, recipients: string[]): void {
    for (const accountId of recipients) {
      this.sockets.get(accountId)?.emit('match.ended', { matchId: match.id, reason })
    }
    this.logger.log({ event: 'match.ended', matchId: match.id, reason })
  }

  private tick(): void {
    this.matchmaking.tick()
    this.registry.purge()
    this.limiter.purge()
    this.likeLimiter.purge()
  }
}
