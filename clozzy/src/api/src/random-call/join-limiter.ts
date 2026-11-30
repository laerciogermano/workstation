import { Injectable } from '@nestjs/common'
import { Clock } from './clock.js'

export const JOINS_PER_MINUTE = 30
const WINDOW_MS = 60_000

/** Limite de `queue.join` por conta, em janela deslizante. Sobrevive à reconexão. */
@Injectable()
export class JoinLimiter {
  private readonly joins = new Map<string, number[]>()
  private purgedAt = 0

  constructor(private readonly clock: Clock) {}

  allow(accountId: string): boolean {
    const recent = this.recentOf(accountId)
    if (recent.length >= JOINS_PER_MINUTE) return false
    this.joins.set(accountId, [...recent, this.clock.now()])
    return true
  }

  /** Chamado a cada tick: só varre uma vez por janela. */
  purge(): void {
    if (this.clock.now() - this.purgedAt < WINDOW_MS) return
    this.purgedAt = this.clock.now()
    for (const accountId of this.joins.keys()) {
      if (this.recentOf(accountId).length === 0) this.joins.delete(accountId)
    }
  }

  private recentOf(accountId: string): number[] {
    const oldest = this.clock.now() - WINDOW_MS
    return this.joins.get(accountId)?.filter((at) => at > oldest) ?? []
  }
}
