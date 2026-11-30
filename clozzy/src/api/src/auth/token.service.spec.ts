import { randomUUID } from 'node:crypto'
import type { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { describe, expect, it } from 'vitest'
import type { Env } from '../common/env.js'
import { TokenService } from './token.service.js'

const secret = 'segredo-de-teste-com-32-bytes-ou-mais'
const env: Record<string, unknown> = { JWT_SECRET: secret, JWT_ACCESS_TTL: 900, JWT_DEVICE_TTL: 400 * 86_400 }
const jwt = new JwtService()
const tokens = new TokenService(jwt, { get: (key: string) => env[key] } as unknown as ConfigService<Env, true>)

const sub = randomUUID()
const sid = randomUUID()
const did = randomUUID()
const decode = (token: string) => jwt.decode<Record<string, number | string>>(token)

describe('TokenService', () => {
  it('token de acesso: sub, sid, typ, iat e exp de 15 min', async () => {
    const token = await tokens.signAccess({ sub, sid })
    const claims = decode(token)
    expect(claims).toMatchObject({ sub, sid, typ: 'access' })
    expect(Number(claims.exp) - Number(claims.iat)).toBe(900)
    await expect(tokens.verifyAccess(token)).resolves.toEqual({ sub, sid })
  })

  it('token do aparelho: sub, did, typ e exp de 400 dias', async () => {
    const token = await tokens.signDevice({ sub, did })
    const claims = decode(token)
    expect(claims).toMatchObject({ sub, did, typ: 'device' })
    expect(Number(claims.exp) - Number(claims.iat)).toBe(400 * 86_400)
    await expect(tokens.verifyDevice(token)).resolves.toEqual({ sub, did })
  })

  it('um tipo não vale no lugar do outro', async () => {
    await expect(tokens.verifyAccess(await tokens.signDevice({ sub, did }))).resolves.toBeNull()
    await expect(tokens.verifyDevice(await tokens.signAccess({ sub, sid }))).resolves.toBeNull()
  })

  it('recusa token adulterado, vencido, sem exp, sem assinatura, com outro algoritmo ou claim inválida', async () => {
    const now = Math.floor(Date.now() / 1000)
    const claims = { sub, sid, typ: 'access', exp: now + 60 }
    const unsigned = [{ alg: 'none', typ: 'JWT' }, claims]
      .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
      .join('.')
    const bad = [
      undefined,
      'lixo',
      `${unsigned}.`,
      jwt.sign(claims, { secret: 'outro-segredo-com-mais-de-32-bytes-123' }),
      jwt.sign(claims, { secret, algorithm: 'HS512' }),
      jwt.sign({ ...claims, exp: now - 60 }, { secret }),
      jwt.sign({ sub, sid, typ: 'access' }, { secret }),
      jwt.sign({ ...claims, sid: 'x' }, { secret }),
      jwt.sign({ ...claims, sub: 'x' }, { secret }),
    ]
    for (const token of bad) await expect(tokens.verifyAccess(token)).resolves.toBeNull()
    await expect(tokens.verifyAccess(jwt.sign(claims, { secret }))).resolves.toEqual({ sub, sid })
  })
})
