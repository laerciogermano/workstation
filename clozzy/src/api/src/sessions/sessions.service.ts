import { randomUUID } from 'node:crypto'
import { isIP } from 'node:net'
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common'
import { DataSource, IsNull, QueryFailedError, type EntityManager } from 'typeorm'
import { AccountsService } from '../accounts/accounts.service.js'
import type { Account } from '../accounts/entities/account.entity.js'
import { Session } from '../accounts/entities/session.entity.js'
import { BadgeCodeService } from '../auth/badge-code.js'
import { TokenService, type DeviceClaims } from '../auth/token.service.js'
import type { SessionResponseDto } from './dto/session-response.dto.js'

export type RequestOrigin = { ip?: string; userAgent?: string }
export type OpenInput = { deviceToken?: string; reactivate?: boolean; origin: RequestOrigin }
export type BadgeInput = OpenInput & { code: string }

type Bound = { account: Account; session: Session; deviceId: string; created: boolean }

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const UNIQUE_VIOLATION = '23505'
const USER_AGENT_MAX = 512

@Injectable()
export class SessionsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tokens: TokenService,
    private readonly accounts: AccountsService,
    private readonly badges: BadgeCodeService,
  ) {}

  /** F01: o aparelho conhecido volta à mesma conta; o novo ganha uma. */
  async open(input: OpenInput): Promise<SessionResponseDto> {
    const claims = await this.tokens.verifyDevice(input.deviceToken)
    return this.respond(await this.transaction((db) => this.bindDevice(db, claims, input)))
  }

  /** F07: o aparelho passa à conta do código, com `did` novo. A conta anterior não é apagada. */
  async openByBadge(input: BadgeInput): Promise<SessionResponseDto> {
    const claims = await this.tokens.verifyDevice(input.deviceToken)
    return this.respond(await this.transaction((db) => this.bindBadge(db, claims, input)))
  }

  /** F08 sair: revoga só esta sessão. */
  async revoke(sessionId: string): Promise<void> {
    await this.dataSource.getRepository(Session).update({ id: sessionId, revokedAt: IsNull() }, { revokedAt: new Date() })
  }

  /** Corrida no mesmo aparelho esbarra no índice único: repete a transação uma vez. */
  private async transaction<T>(work: (db: EntityManager) => Promise<T>): Promise<T> {
    try {
      return await this.dataSource.transaction(work)
    } catch (error) {
      if (!isUniqueViolation(error)) throw error
      return this.dataSource.transaction(work)
    }
  }

  private async bindDevice(db: EntityManager, claims: DeviceClaims | null, input: OpenInput): Promise<Bound> {
    const account = claims ? await this.lockKnownAccount(db, claims) : null
    if (!claims || !account || account.status === 'deleted') {
      const fresh = await this.accounts.createImplicit(db)
      const deviceId = randomUUID()
      const session = await this.insertSession(db, { accountId: fresh.id, deviceId, origin: input.origin })
      return { account: fresh, session, deviceId, created: true }
    }
    await this.requireActive(db, account, input.reactivate)
    const session = await this.renewOrInsert(db, { accountId: account.id, deviceId: claims.did, origin: input.origin })
    return { account, session, deviceId: claims.did, created: false }
  }

  private async bindBadge(db: EntityManager, claims: DeviceClaims | null, input: BadgeInput): Promise<Bound> {
    const account = await this.accounts.findByBadge(db, this.badges.hash(input.code))
    if (!account || account.status === 'deleted') throw new BadRequestException({ code: 'invalid_badge_code' })
    await this.requireActive(db, account, input.reactivate)
    if (claims) {
      await db.update(Session, { deviceId: claims.did, revokedAt: IsNull() }, { revokedAt: new Date() })
    }
    const deviceId = randomUUID()
    const session = await this.insertSession(db, { accountId: account.id, deviceId, origin: input.origin })
    return { account, session, deviceId, created: false }
  }

  /** Conta ligada ao aparelho do token, travada até o commit. */
  private async lockKnownAccount(db: EntityManager, { sub, did }: DeviceClaims): Promise<Account | null> {
    const latest = await db.findOne(Session, {
      select: { id: true, accountId: true },
      where: { deviceId: did, account: { publicId: sub } },
      order: { id: 'DESC' },
    })
    return latest ? this.accounts.lock(db, latest.accountId) : null
  }

  private async requireActive(db: EntityManager, account: Account, reactivate = false): Promise<void> {
    if (account.status !== 'deactivated') return
    if (!reactivate) throw new ForbiddenException({ code: 'account_deactivated' })
    await this.accounts.reactivate(db, account.id)
  }

  /** Renovar mantém o `sid`: outra aba com o token de acesso anterior segue válida. */
  private async renewOrInsert(db: EntityManager, input: NewSession): Promise<Session> {
    const current = await db.findOneBy(Session, { deviceId: input.deviceId, revokedAt: IsNull() })
    const now = new Date()
    if (current && current.accountId === input.accountId && current.expiresAt > now) {
      const changes = { lastSeenAt: now, expiresAt: expiry(now), ...auditOf(input.origin) }
      await db.update(Session, { id: current.id }, changes)
      return Object.assign(current, changes)
    }
    if (current) await db.update(Session, { id: current.id }, { revokedAt: now })
    return this.insertSession(db, input)
  }

  private insertSession(db: EntityManager, { accountId, deviceId, origin }: NewSession): Promise<Session> {
    const now = new Date()
    return db.save(
      db.create(Session, {
        accountId,
        deviceId,
        createdAt: now,
        lastSeenAt: now,
        expiresAt: expiry(now),
        revokedAt: null,
        ...auditOf(origin),
      }),
    )
  }

  private async respond({ account, session, deviceId, created }: Bound): Promise<SessionResponseDto> {
    const dto = await this.accounts.getDto(account.id)
    const [accessToken, deviceToken] = await Promise.all([
      this.tokens.signAccess({ sub: dto.id, sid: session.publicId }),
      this.tokens.signDevice({ sub: dto.id, did: deviceId }),
    ])
    return {
      account: dto,
      session: {
        id: session.publicId,
        createdAt: session.createdAt.toISOString(),
        lastSeenAt: session.lastSeenAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
      },
      created,
      accessToken,
      deviceToken,
    }
  }
}

type NewSession = { accountId: string; deviceId: string; origin: RequestOrigin }

const expiry = (from: Date) => new Date(from.getTime() + SESSION_TTL_MS)

function auditOf({ ip, userAgent }: RequestOrigin) {
  const address = ip?.split('%')[0]
  return { ip: address && isIP(address) ? address : null, userAgent: userAgent?.slice(0, USER_AGENT_MAX) ?? null }
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof QueryFailedError && (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
}
