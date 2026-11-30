import { createHmac } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Env } from '../common/env.js'
import { Clock } from './clock.js'

export const TURN_TTL_SECONDS = 60 * 60

export type IceServer = { urls: string[]; username?: string; credential?: string }

export type IceConfig = {
  iceServers: IceServer[]
  /** só com `RANDOM_CALL_ICE_POLICY=relay`: o navegador usa apenas o TURN */
  iceTransportPolicy?: 'relay'
}

/** STUN e credencial TURN efêmera do coturn (`use-auth-secret`), gerados aqui, sem chamada externa. */
@Injectable()
export class IceService {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly clock: Clock,
  ) {}

  configFor(accountPublicId: string): IceConfig {
    const host = this.config.get('TURN_HOST', { infer: true })
    if (!host) return { iceServers: [] }

    const username = `${Math.floor(this.clock.now() / 1000) + TURN_TTL_SECONDS}:${accountPublicId}`
    const credential = createHmac('sha1', this.config.get('TURN_SECRET', { infer: true }))
      .update(username)
      .digest('base64')
    const turn = [`turn:${host}:3478?transport=udp`, `turn:${host}:3478?transport=tcp`, `turns:${host}:5349?transport=tcp`]
    const isRelayOnly = this.config.get('RANDOM_CALL_ICE_POLICY', { infer: true }) === 'relay'

    return {
      iceServers: [{ urls: [`stun:${host}:3478`] }, { urls: turn, username, credential }],
      ...(isRelayOnly && { iceTransportPolicy: 'relay' }),
    }
  }
}
