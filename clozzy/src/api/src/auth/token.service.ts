import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { isUUID } from 'class-validator'
import type { Env } from '../common/env.js'

/** `sub` = conta · `sid` = sessão. */
export type AccessClaims = { sub: string; sid: string }
/** `sub` = conta · `did` = aparelho. */
export type DeviceClaims = { sub: string; did: string }

type TokenType = 'access' | 'device'

const ALGORITHM = 'HS256'

/** Único lugar que assina e verifica JWT (D30–D32). */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  signAccess({ sub, sid }: AccessClaims): Promise<string> {
    return this.sign({ sub, sid, typ: 'access' }, this.config.get('JWT_ACCESS_TTL', { infer: true }))
  }

  signDevice({ sub, did }: DeviceClaims): Promise<string> {
    return this.sign({ sub, did, typ: 'device' }, this.config.get('JWT_DEVICE_TTL', { infer: true }))
  }

  /** `null` = token ausente, adulterado, vencido ou de outro tipo. */
  async verifyAccess(token: string | undefined): Promise<AccessClaims | null> {
    const claims = await this.verify(token, 'access')
    if (!claims || !isUUID(claims.sub) || !isUUID(claims.sid)) return null
    return { sub: claims.sub as string, sid: claims.sid as string }
  }

  async verifyDevice(token: string | undefined): Promise<DeviceClaims | null> {
    const claims = await this.verify(token, 'device')
    if (!claims || !isUUID(claims.sub) || !isUUID(claims.did)) return null
    return { sub: claims.sub as string, did: claims.did as string }
  }

  private sign(payload: object, expiresIn: number): Promise<string> {
    return this.jwt.signAsync(payload, {
      secret: this.config.get('JWT_SECRET', { infer: true }),
      algorithm: ALGORITHM,
      expiresIn,
    })
  }

  private async verify(token: string | undefined, type: TokenType) {
    if (!token) return null
    try {
      const claims = await this.jwt.verifyAsync<Record<string, unknown>>(token, {
        secret: this.config.get('JWT_SECRET', { infer: true }),
        algorithms: [ALGORITHM],
      })
      // a biblioteca só confere `exp` quando ele existe
      return claims.typ === type && typeof claims.exp === 'number' ? claims : null
    } catch {
      return null
    }
  }
}
