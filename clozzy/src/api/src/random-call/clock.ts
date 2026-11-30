/** Relógio injetado: as regras de tempo são testadas sem espera. */
export abstract class Clock {
  abstract now(): number
}

export const systemClock: Clock = { now: () => Date.now() }
