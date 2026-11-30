import { createHash, createHmac } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Env } from '../common/env.js'

/** Crockford base32, sem I, L, O e U. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const SYMBOLS = 16
const BITS_PER_SYMBOL = 5
const CODE_BYTES = (SYMBOLS * BITS_PER_SYMBOL) / 8

@Injectable()
export class BadgeCodeService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  /** 16 símbolos (80 bits) a partir do HMAC do id da conta e da versão. */
  derive(accountId: string, version: number): string {
    const mac = createHmac('sha256', this.config.get('BADGE_SECRET', { infer: true }))
      .update(`${accountId}:${version}`)
      .digest()
    const bits = BigInt(`0x${mac.subarray(0, CODE_BYTES).toString('hex')}`)
    const symbols = Array.from({ length: SYMBOLS }, (_, index) => {
      const shift = BigInt((SYMBOLS - 1 - index) * BITS_PER_SYMBOL)
      return ALPHABET.charAt(Number((bits >> shift) & 31n))
    }).join('')
    return symbols.replace(/(.{4})(?!$)/g, '$1-')
  }

  /** Sem hífen, em maiúsculas, com O→0 e I/L→1 (D25). */
  normalize(input: string): string {
    return input.replace(/[\s-]/g, '').toUpperCase().replaceAll('O', '0').replace(/[IL]/g, '1')
  }

  hash(code: string): Buffer {
    return createHash('sha256').update(this.normalize(code)).digest()
  }
}
