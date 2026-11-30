import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { IsNull, MoreThan, Repository } from 'typeorm'
import { Session } from '../accounts/entities/session.entity.js'
import type { AuthContext } from './current-auth.decorator.js'
import { TokenService } from './token.service.js'

/** D36: JWT válido e, no banco, sessão não revogada, não vencida e conta ativa. Vale para REST e socket. */
@Injectable()
export class SessionAuthenticator {
  constructor(
    private readonly tokens: TokenService,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  /** `null` = sem sessão válida. */
  async authenticate(accessToken: string | undefined): Promise<AuthContext | null> {
    const claims = await this.tokens.verifyAccess(accessToken)
    if (!claims) return null

    const session = await this.sessions.findOne({
      select: { id: true, accountId: true },
      where: {
        publicId: claims.sid,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
        account: { publicId: claims.sub, status: 'active' },
      },
    })
    if (!session) return null

    await this.sessions.update({ id: session.id }, { lastSeenAt: new Date() })
    return { accountId: session.accountId, sessionId: session.id }
  }
}
