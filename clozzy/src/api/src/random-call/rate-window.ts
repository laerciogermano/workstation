import type { Clock } from './clock.js'

/** Limite por conta em janela deslizante. Sobrevive à reconexão. */
export abstract class RateWindow {
  private readonly hits = new Map<string, number[]>()
  private purgedAt = 0

  constructor(
    private readonly clock: Clock,
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  allow(accountId: string): boolean {
    const recent = this.recentOf(accountId)
    if (recent.length >= this.limit) return false
    this.hits.set(accountId, [...recent, this.clock.now()])
    return true
  }

  /** Chamado a cada tick: só varre uma vez por janela. */
  purge(): void {
    if (this.clock.now() - this.purgedAt < this.windowMs) return
    this.purgedAt = this.clock.now()
    for (const accountId of this.hits.keys()) {
      if (this.recentOf(accountId).length === 0) this.hits.delete(accountId)
    }
  }

  private recentOf(accountId: string): number[] {
    const oldest = this.clock.now() - this.windowMs
    return this.hits.get(accountId)?.filter((at) => at > oldest) ?? []
  }
}
