import { randomUUID } from 'node:crypto'
import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { Clock } from './clock.js'

export const CONNECT_TIMEOUT_MS = 8_000
export const RECONNECT_GRACE_MS = 5_000
export const REPORT_WINDOW_MS = 10 * 60_000
export const RECENT_PAIR_MS = 10 * 60_000
/** passada a janela, o par fica mais um pouco: a denúncia atrasada ouve 403, não 404 */
const ENDED_RETENTION_MS = 2 * REPORT_WINDOW_MS

export type EndReason = 'skipped' | 'stopped' | 'reported' | 'timeout' | 'disconnected'

export type Match = {
  id: string
  offerAccountId: string
  answerAccountId: string
  createdAt: number
  endedAt: number | null
  /** quem curtiu neste par; some com o fim dele */
  likedBy: Set<string>
  /** só nos pares formados pela proximidade (EP03) */
  nearby?: NearbyDetails
}

export type NearbyDetails = { distanceM: number; radiusM: number; queuedMs: number }

/** `mutual`: a segunda curtida; acontece uma vez por par */
export type LikeResult = 'liked' | 'mutual' | 'already_liked' | 'not_in_call'

export type MatchListener = {
  matched(match: Match): void
  /** `recipients`: quem precisa saber que o par acabou */
  ended(match: Match, reason: EndReason, recipients: string[]): void
}

export type Reportable =
  | { status: 'unknown' | 'forbidden' }
  | { status: 'ok'; reportedId: string }

export const pairKey = (a: string, b: string) => (a < b ? `${a}:${b}` : `${b}:${a}`)

export const partnerOf = (match: Match, accountId: string) =>
  match.offerAccountId === accountId ? match.answerAccountId : match.offerAccountId

const participantsOf = (match: Match) => [match.offerAccountId, match.answerAccountId]

/** Pares ativos, pares recentes e os prazos da chamada. Nada disso vai para o banco. */
@Injectable()
export class MatchRegistry implements OnModuleDestroy {
  private readonly matches = new Map<string, Match>()
  private readonly activeByAccount = new Map<string, Match>()
  private readonly connected = new Map<string, Set<string>>()
  /** em ordem de término: a limpeza para no primeiro que ainda vale */
  private readonly endedIds = new Set<string>()
  /** em ordem do último encontro */
  private readonly lastMet = new Map<string, number>()
  private readonly connectTimers = new Map<string, NodeJS.Timeout>()
  private readonly dropTimers = new Map<string, NodeJS.Timeout>()
  private listener: MatchListener | undefined

  constructor(private readonly clock: Clock) {}

  subscribe(listener: MatchListener): void {
    this.listener = listener
  }

  create(offerAccountId: string, answerAccountId: string, nearby?: NearbyDetails): Match {
    const match: Match = {
      id: randomUUID(),
      offerAccountId,
      answerAccountId,
      createdAt: this.clock.now(),
      endedAt: null,
      likedBy: new Set(),
      nearby,
    }
    this.matches.set(match.id, match)
    for (const accountId of participantsOf(match)) this.activeByAccount.set(accountId, match)
    this.remember(match)
    const timer = setTimeout(() => this.end(match.id, 'timeout'), CONNECT_TIMEOUT_MS)
    this.connectTimers.set(match.id, timer.unref())
    this.listener?.matched(match)
    return match
  }

  activeOf(accountId: string): Match | undefined {
    return this.activeByAccount.get(accountId)
  }

  /** O prazo de conexão só cai quando os dois confirmam. `false` = confirmação ignorada. */
  confirmConnected(matchId: string, accountId: string): boolean {
    const match = this.activeOf(accountId)
    if (match?.id !== matchId) return false
    const confirmed = this.connected.get(matchId) ?? new Set<string>()
    if (confirmed.has(accountId)) return false
    this.connected.set(matchId, confirmed.add(accountId))
    if (confirmed.size === 2) this.clearConnectTimer(matchId)
    return true
  }

  /** Uma curtida por conta em cada par. Curtir não muda o resto da chamada. */
  like(matchId: string, accountId: string): LikeResult {
    const match = this.activeOf(accountId)
    if (match?.id !== matchId) return 'not_in_call'
    if (match.likedBy.has(accountId)) return 'already_liked'
    match.likedBy.add(accountId)
    return match.likedBy.size === 2 ? 'mutual' : 'liked'
  }

  /** `silent`: participante que causou o fim e não precisa do aviso. */
  end(matchId: string, reason: EndReason, { silent }: { silent?: string } = {}): boolean {
    const match = this.matches.get(matchId)
    if (!match || match.endedAt !== null) return false
    match.endedAt = this.clock.now()
    this.clearConnectTimer(matchId)
    this.connected.delete(matchId)
    match.likedBy.clear()
    this.endedIds.add(matchId)
    for (const accountId of participantsOf(match)) {
      this.activeByAccount.delete(accountId)
      this.cancelDrop(accountId)
    }
    this.remember(match)
    this.listener?.ended(match, reason, participantsOf(match).filter((accountId) => accountId !== silent))
    return true
  }

  endBetween(a: string, b: string, reason: EndReason): void {
    const match = this.activeOf(a)
    if (match && partnerOf(match, a) === b) this.end(match.id, reason)
  }

  /** Socket caiu no meio da chamada: o par espera a volta por alguns segundos. */
  dropAfterGrace(accountId: string): void {
    const match = this.activeOf(accountId)
    if (!match) return
    this.cancelDrop(accountId)
    const timer = setTimeout(() => this.end(match.id, 'disconnected', { silent: accountId }), RECONNECT_GRACE_MS)
    this.dropTimers.set(accountId, timer.unref())
  }

  cancelDrop(accountId: string): void {
    clearTimeout(this.dropTimers.get(accountId))
    this.dropTimers.delete(accountId)
  }

  metRecently(a: string, b: string): boolean {
    const at = this.lastMet.get(pairKey(a, b))
    return at !== undefined && this.clock.now() - at < RECENT_PAIR_MS
  }

  /** Só participante, durante o par ou até 10 min depois. */
  reportable(matchId: string, accountId: string): Reportable {
    const match = this.matches.get(matchId)
    if (!match) return { status: 'unknown' }
    const isLate = match.endedAt !== null && this.clock.now() - match.endedAt > REPORT_WINDOW_MS
    if (isLate || !participantsOf(match).includes(accountId)) return { status: 'forbidden' }
    return { status: 'ok', reportedId: partnerOf(match, accountId) }
  }

  purge(): void {
    const now = this.clock.now()
    for (const matchId of this.endedIds) {
      const endedAt = this.matches.get(matchId)?.endedAt ?? 0
      if (now - endedAt <= ENDED_RETENTION_MS) break
      this.endedIds.delete(matchId)
      this.matches.delete(matchId)
    }
    for (const [key, at] of this.lastMet) {
      if (now - at < RECENT_PAIR_MS) break
      this.lastMet.delete(key)
    }
  }

  onModuleDestroy(): void {
    for (const timer of [...this.connectTimers.values(), ...this.dropTimers.values()]) clearTimeout(timer)
  }

  private remember(match: Match): void {
    const key = pairKey(match.offerAccountId, match.answerAccountId)
    this.lastMet.delete(key)
    this.lastMet.set(key, this.clock.now())
  }

  private clearConnectTimer(matchId: string): void {
    clearTimeout(this.connectTimers.get(matchId))
    this.connectTimers.delete(matchId)
  }
}
