import { SetMetadata, type ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'

export type RateLimitName = 'global' | 'sessions' | 'badge'

const RATE_LIMIT = 'clozzy:rate-limit'
const reflector = new Reflector()

/** Troca o limite por minuto da rota. Sem o decorator, vale o geral. */
export const RateLimit = (name: Exclude<RateLimitName, 'global'>) => SetMetadata(RATE_LIMIT, name)

export function rateLimitOf(context: ExecutionContext): RateLimitName {
  return reflector.get<RateLimitName | undefined>(RATE_LIMIT, context.getHandler()) ?? 'global'
}
