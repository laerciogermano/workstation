import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { hashClientUuid } from './client-uuid.hash'

/** 30 dias, em segundos. */
export const TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60

/** `sub` = `public_id` da conta · `sid` = `public_id` da sessão. */
export type TokenPayload = { sub: string; sid: string; iat?: number; exp?: number }

@Injectable()
export class TokenService {
  constructor(private readonly jwt: JwtService) {}

  hashClientUuid(clientUuid: string): Buffer {
    return hashClientUuid(clientUuid)
  }

  sign(sub: string, sid: string): Promise<string> {
    return this.jwt.signAsync({ sub, sid })
  }
}
