import { createHash, createHmac } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Env } from '../common/env'

/** Crockford base32, sem I, L, O e U. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

@Injectable()
export class BadgeCodeService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  /** 16 símbolos (80 bits) a partir do HMAC do id interno e da versão. */
  derive(accountId: string, version: number): string {
    const mac = createHmac('sha256', this.config.get('BADGE_SECRET', { infer: true }))
      .update(`${accountId}:${version}`)
      .digest()
    let bits = 0n
    for (const byte of mac.subarray(0, 10)) bits = (bits << 8n) | BigInt(byte)
    let raw = ''
    for (let index = 0; index < 16; index += 1) {
      const symbol = Number((bits >> BigInt(75 - index * 5)) & 31n)
      raw += ALPHABET[symbol] ?? ''
    }
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12)}`
  }

  /** Sem hífen, em maiúsculas, com O→0 e I/L→1. */
  normalize(input: string): string {
    return input.replace(/[\s-]/g, '').toUpperCase().replaceAll('O', '0').replaceAll('I', '1').replaceAll('L', '1')
  }

  hash(code: string): Buffer {
    return createHash('sha256').update(this.normalize(code)).digest()
  }
}
