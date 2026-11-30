import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'
import type { AuthContext } from './current-auth.decorator.js'
import { SessionAuthenticator } from './session-authenticator.js'

const BEARER = /^Bearer (\S+)$/i

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authenticator: SessionAuthenticator) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { auth?: AuthContext }>()
    const auth = await this.authenticator.authenticate(BEARER.exec(request.headers.authorization ?? '')?.[1])
    if (!auth) throw new UnauthorizedException()

    request.auth = auth
    return true
  }
}
