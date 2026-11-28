import { Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PassportStrategy } from '@nestjs/passport'
import { InjectRepository } from '@nestjs/typeorm'
import { isUUID } from 'class-validator'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { IsNull, Repository } from 'typeorm'
import { Session } from '../accounts/entities/session.entity'
import type { Env } from '../common/env'
import type { AuthContext } from './current-auth.decorator'
import type { TokenPayload } from './token.service'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService<Env, true>,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('JWT_SECRET', { infer: true }),
      algorithms: ['HS256'],
      ignoreExpiration: false,
    })
  }

  /** Assinatura e `exp` já conferidos; aqui valem `revoked_at` e o status da conta. */
  async validate({ sub, sid, exp }: Partial<TokenPayload>): Promise<AuthContext> {
    if (!isUUID(sub) || !isUUID(sid) || typeof exp !== 'number') throw new UnauthorizedException()
    const session = await this.sessions.findOne({
      where: { publicId: sid, revokedAt: IsNull(), account: { publicId: sub, status: 'active' } },
    })
    if (!session) throw new UnauthorizedException()
    return { accountId: session.accountId, sessionId: session.id }
  }
}
