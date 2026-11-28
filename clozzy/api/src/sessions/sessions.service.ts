import { ForbiddenException, Injectable } from '@nestjs/common'
import { isIP } from 'node:net'
import { DataSource, type EntityManager, IsNull, QueryFailedError } from 'typeorm'
import { v7 as uuidv7 } from 'uuid'
import { AccountsService } from '../accounts/accounts.service'
import { Account } from '../accounts/entities/account.entity'
import { Session } from '../accounts/entities/session.entity'
import { TOKEN_TTL_SECONDS, TokenService } from '../auth/token.service'
import type { SessionResponseDto } from './dto/session-response.dto'

export type RequestMeta = { ip?: string; userAgent?: string }

type Opened = { account: Account; session: Session; created: boolean }

/** O vínculo do UUID mudou de conta entre a leitura e a trava. */
class StaleBindingError extends Error {}

@Injectable()
export class SessionsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tokens: TokenService,
    private readonly accounts: AccountsService,
  ) {}

  /** F01 (e reativação do F05). */
  async openSession(clientUuid: string, reactivate: boolean, meta: RequestMeta): Promise<SessionResponseDto> {
    const hash = this.tokens.hashClientUuid(clientUuid)
    const open = () => this.dataSource.transaction((db) => this.resolve(db, hash, reactivate, meta))

    // dois requests com o mesmo UUID: repete a transação uma vez
    const { account, session, created } = await open().catch((error: unknown) => {
      if (isRetryable(error)) return open()
      throw error
    })

    return {
      accessToken: await this.tokens.sign(account.publicId, session.publicId),
      tokenType: 'Bearer',
      expiresIn: TOKEN_TTL_SECONDS,
      account: await this.accounts.getDto(account.id),
      session: {
        id: session.publicId,
        createdAt: session.createdAt.toISOString(),
        lastSeenAt: session.lastSeenAt.toISOString(),
      },
      created,
    }
  }

  /** F05 sair: revoga só esta sessão; o hash fica para o aparelho voltar. */
  async revoke(sessionId: string): Promise<void> {
    await this.dataSource
      .getRepository(Session)
      .update({ id: sessionId, revokedAt: IsNull() }, { revokedAt: new Date() })
  }

  private async resolve(db: EntityManager, hash: Buffer, reactivate: boolean, meta: RequestMeta): Promise<Opened> {
    const latest = () => db.findOne(Session, { where: { clientUuidHash: hash }, order: { id: 'DESC' } })

    const found = await latest()
    if (!found) return this.createAccount(db, hash, meta)

    // trava a conta (mesma ordem de desativar/excluir) e relê o vínculo
    const account = await db.findOne(Account, { where: { id: found.accountId }, lock: { mode: 'pessimistic_write' } })
    const current = await latest()
    if (!current) return this.createAccount(db, hash, meta)
    if (!account || current.accountId !== account.id) throw new StaleBindingError()
    if (account.status === 'deleted') return this.createAccount(db, hash, meta)

    if (account.status === 'deactivated') {
      if (!reactivate) {
        throw new ForbiddenException({ code: 'account_deactivated', message: 'Conta desativada.' })
      }
      await this.accounts.reactivate(db, account.id)
    }

    if (current.revokedAt) {
      return { account, session: await this.insertSession(db, account.id, hash, meta), created: false }
    }

    const seen = { lastSeenAt: new Date(), ...origin(meta) }
    await db.update(Session, { id: current.id }, seen)
    return { account, session: Object.assign(current, seen), created: false }
  }

  private async createAccount(db: EntityManager, hash: Buffer, meta: RequestMeta): Promise<Opened> {
    const account = await this.accounts.createImplicit(db)
    return { account, session: await this.insertSession(db, account.id, hash, meta), created: true }
  }

  private insertSession(db: EntityManager, accountId: string, hash: Buffer, meta: RequestMeta): Promise<Session> {
    const now = new Date()
    return db.save(
      db.create(Session, {
        publicId: uuidv7(),
        accountId,
        clientUuidHash: hash,
        createdAt: now,
        lastSeenAt: now,
        revokedAt: null,
        ...origin(meta),
      }),
    )
  }
}

function origin({ ip, userAgent }: RequestMeta) {
  // com TRUST_PROXY o IP vem de header: só grava o que o `inet` aceita
  const address = ip?.split('%')[0]
  return { ip: address && isIP(address) ? address : null, userAgent: userAgent?.slice(0, 512) ?? null }
}

function isRetryable(error: unknown): boolean {
  if (error instanceof StaleBindingError) return true
  if (!(error instanceof QueryFailedError)) return false
  const { code, constraint } = error.driverError as { code?: string; constraint?: string }
  return code === '23505' && constraint === 'sessions_client_uuid_active_uidx'
}
