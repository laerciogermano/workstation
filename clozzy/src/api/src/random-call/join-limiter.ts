import { Injectable } from '@nestjs/common'
import { Clock } from './clock.js'
import { RateWindow } from './rate-window.js'

export const JOINS_PER_MINUTE = 30
const WINDOW_MS = 60_000

/** Limite de `queue.join`. */
@Injectable()
export class JoinLimiter extends RateWindow {
  constructor(clock: Clock) {
    super(clock, JOINS_PER_MINUTE, WINDOW_MS)
  }
}
