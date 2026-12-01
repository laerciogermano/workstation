import { Injectable } from '@nestjs/common'
import { Clock } from './clock.js'
import { RateWindow } from './rate-window.js'

export const LIKES_PER_WINDOW = 5
export const LIKE_WINDOW_MS = 10_000

/** Limite de `call.like`: segura a repetição. */
@Injectable()
export class LikeLimiter extends RateWindow {
  constructor(clock: Clock) {
    super(clock, LIKES_PER_WINDOW, LIKE_WINDOW_MS)
  }
}
