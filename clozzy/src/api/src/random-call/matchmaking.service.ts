import { Injectable } from '@nestjs/common'
import { Clock } from './clock.js'
import { distanceBetween, publicDistance, radiusFor, type Position } from './geo.js'
import { MatchRegistry, pairKey } from './match-registry.js'

export const SCAN_LIMIT = 50
export const REGION_FALLBACK_MS = 2_000
export const REPEAT_WAIT_MS = 10_000
export const TICK_MS = 500

export type Waiter = {
  /** conta: ocupa um único lugar na fila */
  id: string
  region: string
  since: number
  excluded: ReadonlySet<string>
  /** só na fila Pessoas próximas, e só na memória (EP03) */
  position?: Position
}

type NearbyWaiter = Waiter & { position: Position }
type Candidate = { waiter: Waiter; distance: number }

const isNearby = (waiter: Waiter): waiter is NearbyWaiter => waiter.position !== undefined

/** FIFO por ordem de inserção. Com duas instâncias da API, troca-se por um adaptador em Redis. */
export type MatchQueue = Map<string, Waiter>

/**
 * Fila e algoritmo de pareamento. Sem I/O.
 * Nenhum `await` entre `pick` e os `delete`: é o que impede o par duplicado.
 */
@Injectable()
export class MatchmakingService {
  private readonly randomQueue: MatchQueue = new Map()
  private readonly nearbyQueue: MatchQueue = new Map()
  /** denúncias feitas com o processo no ar: valem mesmo para quem já tinha carregado a exclusão */
  private readonly blocked = new Set<string>()

  constructor(
    private readonly registry: MatchRegistry,
    private readonly clock: Clock,
  ) {}

  get size(): number {
    return this.randomQueue.size + this.nearbyQueue.size
  }

  isWaiting(id: string): boolean {
    return this.randomQueue.has(id) || this.nearbyQueue.has(id)
  }

  /** Com `position`, entra na fila Pessoas próximas; sem ela, na fila do mundo todo. */
  join(entry: Omit<Waiter, 'since'>): void {
    const waiter = { ...entry, since: this.clock.now() }
    this.leave(waiter.id)
    // o mais antigo cria a offer
    if (!this.pair(waiter, 'partner')) this.queueOf(waiter).set(waiter.id, waiter)
  }

  /** Posição nova de quem espera por perto: a espera continua contando. */
  move(id: string, position: Position): void {
    const waiter = this.nearbyQueue.get(id)
    if (!waiter) return
    const moved = { ...waiter, position }
    this.nearbyQueue.set(id, moved)
    this.pair(moved, 'waiter')
  }

  leave(id: string): void {
    this.randomQueue.delete(id)
    this.nearbyQueue.delete(id)
  }

  block(a: string, b: string): void {
    this.blocked.add(pairKey(a, b))
  }

  /** Denúncia removida: o par volta a ser possível (RN-20). */
  unblock(a: string, b: string): void {
    this.blocked.delete(pairKey(a, b))
  }

  /** Quem já espera passa a aceitar as regras relaxadas. */
  tick(): void {
    for (const queue of [this.randomQueue, this.nearbyQueue]) {
      for (const waiter of [...queue.values()]) {
        if (!queue.has(waiter.id)) continue // já pareado neste ciclo
        this.pair(waiter, 'waiter')
      }
    }
  }

  private queueOf(waiter: Waiter): MatchQueue {
    return isNearby(waiter) ? this.nearbyQueue : this.randomQueue
  }

  /** Forma o par, se houver. `offer` diz qual dos dois cria a offer. */
  private pair(waiter: Waiter, offer: 'waiter' | 'partner'): boolean {
    const now = this.clock.now()
    const partner = isNearby(waiter) ? this.pickNearby(waiter, now) : this.pick(waiter, now)
    if (!partner) return false
    this.leave(waiter.id)
    this.leave(partner.id)
    const [first, second] = offer === 'waiter' ? [waiter, partner] : [partner, waiter]
    this.registry.create(first.id, second.id, this.nearbyDetails(waiter, partner, now))
    return true
  }

  private nearbyDetails(waiter: Waiter, partner: Waiter, now: number) {
    if (!isNearby(waiter) || !isNearby(partner)) return undefined
    const queuedMs = now - Math.min(waiter.since, partner.since)
    return {
      distanceM: publicDistance(distanceBetween(waiter.position, partner.position)),
      radiusM: radiusFor(queuedMs),
      queuedMs,
    }
  }

  /**
   * Entre os 50 mais antigos: mesma região; depois de 2 s, qualquer região;
   * par recém-visto só depois de 10 s e se não houver outra opção.
   */
  private pick(waiter: Waiter, now: number): Waiter | undefined {
    let otherRegion: Waiter | undefined
    let repeated: Waiter | undefined
    for (const candidate of this.eligible(waiter, this.randomQueue)) {
      const waited = now - Math.min(waiter.since, candidate.since)
      if (this.registry.metRecently(waiter.id, candidate.id)) {
        if (waited >= REPEAT_WAIT_MS) repeated ??= candidate
        continue
      }
      if (candidate.region === waiter.region) return candidate
      if (waited >= REGION_FALLBACK_MS) otherRegion ??= candidate
    }
    return otherRegion ?? repeated
  }

  /**
   * Entre os 50 mais antigos: o mais perto dentro do raio da espera;
   * par recém-visto só depois de 10 s e se não houver outra opção.
   */
  private pickNearby(waiter: NearbyWaiter, now: number): Waiter | undefined {
    let closest: Candidate | undefined
    let repeated: Candidate | undefined
    for (const candidate of this.eligible(waiter, this.nearbyQueue)) {
      if (!isNearby(candidate)) continue
      const waited = now - Math.min(waiter.since, candidate.since)
      const distance = distanceBetween(waiter.position, candidate.position)
      if (distance > radiusFor(waited)) continue
      const found = { waiter: candidate, distance }
      if (this.registry.metRecently(waiter.id, candidate.id)) {
        if (waited >= REPEAT_WAIT_MS && distance < (repeated?.distance ?? Infinity)) repeated = found
        continue
      }
      if (distance < (closest?.distance ?? Infinity)) closest = found
    }
    return (closest ?? repeated)?.waiter
  }

  private *eligible(waiter: Waiter, queue: MatchQueue): Generator<Waiter> {
    let scanned = 0
    for (const candidate of queue.values()) {
      if (scanned++ === SCAN_LIMIT) return
      if (candidate.id !== waiter.id && !this.isExcluded(waiter, candidate)) yield candidate
    }
  }

  private isExcluded(a: Waiter, b: Waiter): boolean {
    return a.excluded.has(b.id) || b.excluded.has(a.id) || this.blocked.has(pairKey(a.id, b.id))
  }
}
