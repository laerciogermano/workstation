import { createHmac } from 'node:crypto'
import type { ConfigService } from '@nestjs/config'
import { describe, expect, it } from 'vitest'
import type { Env } from '../common/env.js'
import { IceService } from './ice.service.js'

const SECRET = 's'.repeat(32)

const service = (env: Partial<Env>) =>
  new IceService({ get: (key: keyof Env) => env[key] } as unknown as ConfigService<Env, true>, { now: () => 1_000_000 })

describe('IceService', () => {
  it('sem TURN_HOST não anuncia servidor', () => {
    expect(service({ TURN_HOST: '' }).configFor('conta')).toEqual({ iceServers: [] })
  })

  it('credencial do coturn vale 1 h', () => {
    const config = service({ TURN_HOST: 'turn.test', TURN_SECRET: SECRET, RANDOM_CALL_ICE_POLICY: 'all' }).configFor('conta')
    const username = '4600:conta'
    expect(config).toEqual({
      iceServers: [
        { urls: ['stun:turn.test:3478'] },
        {
          urls: [
            'turn:turn.test:3478?transport=udp',
            'turn:turn.test:3478?transport=tcp',
            'turns:turn.test:5349?transport=tcp',
          ],
          username,
          credential: createHmac('sha1', SECRET).update(username).digest('base64'),
        },
      ],
    })
  })

  it('relay força o TURN no navegador', () => {
    const config = service({ TURN_HOST: 'turn.test', TURN_SECRET: SECRET, RANDOM_CALL_ICE_POLICY: 'relay' }).configFor('c')
    expect(config.iceTransportPolicy).toBe('relay')
  })
})
