import type { ConfigService } from '@nestjs/config'
import { describe, expect, it } from 'vitest'
import type { Env } from '../common/env.js'
import { BadgeCodeService } from './badge-code.js'

const service = (secret = 'b'.repeat(32)) =>
  new BadgeCodeService({ get: () => secret } as unknown as ConfigService<Env, true>)

describe('BadgeCodeService', () => {
  const badges = service()

  it('16 símbolos Crockford em grupos de 4', () => {
    expect(badges.derive('1', 1)).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/)
  })

  it('é estável e muda com a conta, a versão e o segredo', () => {
    const code = badges.derive('1', 1)
    expect(badges.derive('1', 1)).toBe(code)
    expect([badges.derive('2', 1), badges.derive('1', 2), service('c'.repeat(32)).derive('1', 1)]).not.toContain(code)
  })

  it('aceita sem hífen, em minúsculas e com O, I e L', () => {
    expect(badges.normalize(' 7k3m-9qxt 2hfd-wo1l ')).toBe('7K3M9QXT2HFDW011')
    expect(badges.hash('o1l')).toEqual(badges.hash('0-11'))
  })
})
