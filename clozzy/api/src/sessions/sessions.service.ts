import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common'
import { isIP } from 'node:net'
import { DataSource, type EntityManager, IsNull } from 'typeorm'
import { v7 as uuidv7 } from 'uuid'
import { AccountsService } from '../accounts/accounts.service'
import type { AccountDto } from '../accounts/account.dto'
import { Account } from '../accounts/entities/account.entity'
import { Session } from '../accounts/entities/session.entity'
import { BadgeCodeService } from '../auth/badge-code'
import { SecretToken } from '../auth/secret-token'

export type RequestMeta = { ip?: string; userAgent?: string }

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

export type OpenedSession = {
  body: {
    account: AccountDto
    session: { id: string; createdAt: string; lastSeenAt: string; expiresAt: string }
    created: boolean
  }
  sessionToken: string
  deviceToken: string
}

type Bound = { account: Account; session: Session; created: boolean; sessionToken: string; deviceToken: string }

@Injectable()
export class SessionsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tokens: SecretToken,
    private readonly accounts: AccountsService,
    private readonly badges: BadgeCodeService,
  ) {}

  /** F01. Cada entrada troca o token de sessão e renova o cookie de aparelho. */
  async openSession(deviceToken: string | null, reactivate: boolean, meta: RequestMeta): Promise<OpenedSession> {
    const bound = await this.dataSource.transaction((db) => this.bindDevice(db, deviceToken, reactivate, meta))
    return this.toOpened(bound)
  }

  /** F07. Liga este aparelho à conta do código e troca os dois tokens. */
  async openByBadge(deviceToken: string | null, code: string, reactivate: boolean, meta: RequestMeta): Promise<OpenedSession> {
    const bound = await this.dataSource.transaction((db) => this.bindBadge(db, deviceToken, code, reactivate, meta))
    return this.toOpened(bound)
  }

  /** F08 sair: revoga só esta sessão. O cookie de aparelho fica. */
  async revoke(sessionId: string): Promise<void> {
    await this.dataSource.getRepository(Session).update({ id: sessionId, revokedAt: IsNull() }, { revokedAt: new Date() })
  }

  private async bindDevice(db: EntityManager, deviceToken: string | null, reactivate: boolean, meta: RequestMeta): Promise<Bound> {
    const now = new Date()
    const deviceHash = deviceToken ? this.tokens.hash(deviceToken) : null
    const current = deviceHash
      ? await db.findOne(Session, { where: { deviceTokenHash: deviceHash }, order: { id: 'DESC' } })
      : null

    let account = current
      ? await db.findOne(Account, { where: { id: current.accountId }, lock: { mode: 'pessimistic_write' } })
      : null
    let created = false

    if (!account || account.status === 'deleted') {
      account = await this.accounts.createImplicit(db)
      created = true
    } else if (account.status === 'deactivated') {
      if (!reactivate) throw new ForbiddenException({ code: 'account_deactivated' })
      await this.accounts.reactivate(db, account.id)
      account.status = 'active'
    }

    if (current && !current.revokedAt) {
      await db.update(Session, { id: current.id }, { revokedAt: now })
    }
    return { account, created, ...(await this.insertSession(db, account.id, now, meta)) }
  }

  private async bindBadge(db: EntityManager, deviceToken: string | null, code: string, reactivate: boolean, meta: RequestMeta): Promise<Bound> {
    const account = await this.accounts.findByBadge(db, this.badges.hash(code))
    if (!account || account.status === 'deleted' || !account.badgeCodeHash) {
      throw new BadRequestException({ code: 'invalid_badge_code' })
    }
    if (account.status === 'deactivated') {
      if (!reactivate) throw new ForbiddenException({ code: 'account_deactivated' })
      await this.accounts.reactivate(db, account.id)
      account.status = 'active'
    }

    const now = new Date()
    const deviceHash = deviceToken ? this.tokens.hash(deviceToken) : null
    if (deviceHash) {
      await db.update(Session, { deviceTokenHash: deviceHash, revokedAt: IsNull() }, { revokedAt: now })
    }
    return { account, created: false, ...(await this.insertSession(db, account.id, now, meta)) }
  }

  private async insertSession(db: EntityManager, accountId: string, now: Date, meta: RequestMeta) {
    const sessionToken = this.tokens.generate()
    const deviceToken = this.tokens.generate()
    const session = await db.save(
      db.create(Session, {
        publicId: uuidv7(),
        accountId,
        deviceTokenHash: this.tokens.hash(deviceToken),
        sessionTokenHash: this.tokens.hash(sessionToken),
        createdAt: now,
        lastSeenAt: now,
        expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
        revokedAt: null,
        ...origin(meta),
      }),
    )
    return { session, sessionToken, deviceToken }
  }

  private async toOpened(bound: Bound): Promise<OpenedSession> {
    return {
      sessionToken: bound.sessionToken,
      deviceToken: bound.deviceToken,
      body: {
        account: await this.accounts.getDto(bound.account.id),
        session: {
          id: bound.session.publicId,
          createdAt: bound.session.createdAt.toISOString(),
          lastSeenAt: bound.session.lastSeenAt.toISOString(),
          expiresAt: bound.session.expiresAt.toISOString(),
        },
        created: bound.created,
      },
    }
  }
}

function origin({ ip, userAgent }: RequestMeta) {
  const address = ip?.split('%')[0]
  return { ip: address && isIP(address) ? address : null, userAgent: userAgent?.slice(0, 512) ?? null }
}
