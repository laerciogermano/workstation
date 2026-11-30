import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Request } from 'express'
import { IsNull, MoreThan, Repository } from 'typeorm'
import { Session } from '../accounts/entities/session.entity.js'
import type { AuthContext } from './current-auth.decorator.js'
import { TokenService } from './token.service.js'

const BEARER = /^Bearer (\S+)$/i

/** D36: JWT válido e, no banco, sessão não revogada, não vencida e conta ativa. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly tokens: TokenService,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { auth?: AuthContext }>()
    const claims = await this.tokens.verifyAccess(BEARER.exec(request.headers.authorization ?? '')?.[1])
    if (!claims) throw new UnauthorizedException()

    const session = await this.sessions.findOne({
      select: { id: true, accountId: true },
      where: {
        publicId: claims.sid,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
        account: { publicId: claims.sub, status: 'active' },
      },
    })
    if (!session) throw new UnauthorizedException()

    request.auth = { accountId: session.accountId, sessionId: session.id }
    await this.sessions.update({ id: session.id }, { lastSeenAt: new Date() })
    return true
  }
}
