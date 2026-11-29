import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Request } from 'express'
import type { Env } from './env'

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

/** POST, PATCH e DELETE exigem Sec-Fetch-Site same-origin, ou Origin = WEB_ORIGIN. */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>()
    if (SAFE.has(request.method)) return true
    const site = request.header('sec-fetch-site')
    if (site === 'same-origin') return true
    if (!site && request.header('origin') === this.config.get('WEB_ORIGIN', { infer: true })) return true
    throw new ForbiddenException({ code: 'csrf_rejected' })
  }
}
