import { Injectable } from '@nestjs/common'
import { Clock } from './clock.js'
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
}

/** FIFO por ordem de inserção. Com duas instâncias da API, troca-se por um adaptador em Redis. */
export type MatchQueue = Map<string, Waiter>

/**
 * Fila e algoritmo de pareamento. Sem I/O.
 * Nenhum `await` entre `pick` e os `delete`: é o que impede o par duplicado.
 */
@Injectable()
export class MatchmakingService {
  private readonly queue: MatchQueue = new Map()
  /** denúncias feitas com o processo no ar: valem mesmo para quem já tinha carregado a exclusão */
  private readonly blocked = new Set<string>()

  constructor(
    private readonly registry: MatchRegistry,
    private readonly clock: Clock,
  ) {}

  get size(): number {
    return this.queue.size
  }

  isWaiting(id: string): boolean {
    return this.queue.has(id)
  }

  join(entry: Omit<Waiter, 'since'>): void {
    const now = this.clock.now()
    const waiter = { ...entry, since: now }
    this.queue.delete(waiter.id)
    const partner = this.pick(waiter, now)
    if (!partner) {
      this.queue.set(waiter.id, waiter)
      return
    }
    this.queue.delete(partner.id)
    // o mais antigo cria a offer
    this.registry.create(partner.id, waiter.id)
  }

  leave(id: string): void {
    this.queue.delete(id)
  }

  block(a: string, b: string): void {
    this.blocked.add(pairKey(a, b))
  }

  /** Quem já espera passa a aceitar as regras relaxadas. */
  tick(): void {
    for (const waiter of [...this.queue.values()]) {
      if (!this.queue.has(waiter.id)) continue // já pareado neste ciclo
      const partner = this.pick(waiter, this.clock.now())
      if (!partner) continue
      this.queue.delete(waiter.id)
      this.queue.delete(partner.id)
      this.registry.create(waiter.id, partner.id)
    }
  }

  /**
   * Entre os 50 mais antigos: mesma região; depois de 2 s, qualquer região;
   * par recém-visto só depois de 10 s e se não houver outra opção.
   */
  private pick(waiter: Waiter, now: number): Waiter | undefined {
    let otherRegion: Waiter | undefined
    let repeated: Waiter | undefined
    let scanned = 0
    for (const candidate of this.queue.values()) {
      if (scanned++ === SCAN_LIMIT) break
      if (candidate.id === waiter.id || this.isExcluded(waiter, candidate)) continue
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

  private isExcluded(a: Waiter, b: Waiter): boolean {
    return a.excluded.has(b.id) || b.excluded.has(a.id) || this.blocked.has(pairKey(a.id, b.id))
  }
}
