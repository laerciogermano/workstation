import { createHash, randomBytes } from 'node:crypto'
import { Injectable } from '@nestjs/common'

/** Token opaco de 256 bits. O banco guarda só o SHA-256. */
@Injectable()
export class SecretToken {
  generate(): string {
    return randomBytes(32).toString('base64url')
  }

  hash(token: string): Buffer {
    return createHash('sha256').update(token).digest()
  }
}
