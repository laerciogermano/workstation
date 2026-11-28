import { createHash } from 'node:crypto'

/** O `clientUuid` vale como senha: só o SHA-256 é guardado. Maiúsculas não mudam o UUID. */
export function hashClientUuid(clientUuid: string): Buffer {
  return createHash('sha256').update(clientUuid.toLowerCase()).digest()
}
