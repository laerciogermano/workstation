import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Request } from 'express'
import { Repository } from 'typeorm'
import { Session } from '../accounts/entities/session.entity'
import type { AuthContext } from './current-auth.decorator'
import { SecretToken } from './secret-token'
import { readCookie, SESSION_COOKIE } from './session-cookie'

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly tokens: SecretToken,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthContext }>()
    const token = readCookie(request.headers.cookie, SESSION_COOKIE)
    if (!token) throw new UnauthorizedException({ code: 'unauthorized' })

    const session = await this.sessions.findOne({
      where: { sessionTokenHash: this.tokens.hash(token) },
      relations: { account: true },
    })
    if (!session?.account) throw new UnauthorizedException({ code: 'unauthorized' })
    if (session.account.status === 'deactivated') {
      throw new ForbiddenException({ code: 'account_deactivated' })
    }
    if (session.revokedAt || session.expiresAt.getTime() <= Date.now() || session.account.status !== 'active') {
      throw new UnauthorizedException({ code: 'unauthorized' })
    }

    request.user = { accountId: session.accountId, sessionId: session.id }
    await this.sessions.update({ id: session.id }, { lastSeenAt: new Date() })
    return true
  }
}
