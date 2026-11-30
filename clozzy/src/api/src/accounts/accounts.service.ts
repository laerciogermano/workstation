import { Injectable, UnauthorizedException } from '@nestjs/common'
import { DataSource, IsNull, type EntityManager } from 'typeorm'
import { BadgeCodeService } from '../auth/badge-code.js'
import { MediaService } from '../media/media.service.js'
import type { AccountDto } from './account.dto.js'
import { Account } from './entities/account.entity.js'
import { Session } from './entities/session.entity.js'

@Injectable()
export class AccountsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly media: MediaService,
    private readonly badges: BadgeCodeService,
  ) {}

  /** F01: conta criada na primeira entrada do aparelho. O hash do crachá nasce junto. */
  async createImplicit(db: EntityManager): Promise<Account> {
    const account = await db.save(db.create(Account, { status: 'active', badgeVersion: 1 }))
    const badgeCodeHash = this.badges.hash(this.badges.derive(account.id, account.badgeVersion))
    await db.update(Account, { id: account.id }, { badgeCodeHash })
    return account
  }

  /** F02 · F04. */
  async rename(accountId: string, displayName: string | null): Promise<AccountDto> {
    await this.dataSource.transaction(async (db) => {
      await this.lockActive(db, accountId)
      await db.update(Account, { id: accountId }, { displayName })
    })
    return this.getDto(accountId)
  }

  /** F06: só leitura. O código é derivado de novo a cada chamada. */
  async badgeCode(accountId: string): Promise<string> {
    const account = await this.dataSource.getRepository(Account).findOneBy({ id: accountId, status: 'active' })
    if (!account) throw new UnauthorizedException()
    return this.badges.derive(account.id, account.badgeVersion)
  }

  /** F07: acha e trava a conta do código. */
  findByBadge(db: EntityManager, badgeCodeHash: Buffer): Promise<Account | null> {
    return db.findOne(Account, { where: { badgeCodeHash }, lock: { mode: 'pessimistic_write' } })
  }

  lock(db: EntityManager, accountId: string): Promise<Account | null> {
    return db.findOne(Account, { where: { id: accountId }, lock: { mode: 'pessimistic_write' } })
  }

  async reactivate(db: EntityManager, accountId: string): Promise<void> {
    await db.update(Account, { id: accountId }, { status: 'active' })
  }

  async getDto(accountId: string): Promise<AccountDto> {
    const account = await this.dataSource.getRepository(Account).findOne({
      where: { id: accountId, status: 'active' },
      relations: { avatarAsset: true },
    })
    if (!account) throw new UnauthorizedException()
    return this.toDto(account)
  }

  async toDto(account: Account): Promise<AccountDto> {
    const asset = account.avatarAsset
    return {
      id: account.publicId,
      handle: account.handle,
      displayName: account.displayName,
      status: 'active',
      avatar: asset ? { id: asset.publicId, url: await this.media.signedUrl(asset) } : null,
      createdAt: account.createdAt.toISOString(),
    }
  }

  /** D9: grava o objeto → transação → apaga o antigo. Se a transação falhar, apaga o novo. */
  async replaceAvatar(accountId: string, input: Buffer): Promise<AccountDto> {
    const account = await this.dataSource.getRepository(Account).findOneBy({ id: accountId, status: 'active' })
    if (!account) throw new UnauthorizedException()
    const stored = await this.media.storeAvatar(account.publicId, input)

    let previousKey: string | null
    try {
      previousKey = await this.dataSource.transaction(async (db) => {
        const { avatarAssetId } = await this.lockActive(db, accountId)
        const assetId = await this.media.createAsset(db, accountId, stored)
        await db.update(Account, { id: accountId }, { avatarAssetId: assetId })
        return avatarAssetId ? this.media.discard(db, avatarAssetId) : null
      })
    } catch (error) {
      await this.media.deleteObject(stored.storageKey)
      throw error
    }

    if (previousKey) await this.media.deleteObject(previousKey)
    return this.getDto(accountId)
  }

  /** Idempotente: sem foto, só devolve a conta. */
  async removeAvatar(accountId: string): Promise<AccountDto> {
    const key = await this.dataSource.transaction(async (db) => {
      const { avatarAssetId } = await this.lockActive(db, accountId)
      if (!avatarAssetId) return null
      await db.update(Account, { id: accountId }, { avatarAssetId: null })
      return this.media.discard(db, avatarAssetId)
    })
    if (key) await this.media.deleteObject(key)
    return this.getDto(accountId)
  }

  /** F08: pausa a conta e revoga todas as sessões; o crachá fica para reativar. */
  async deactivate(accountId: string): Promise<void> {
    await this.dataSource.transaction(async (db) => {
      await this.lockActive(db, accountId)
      await db.update(Account, { id: accountId }, { status: 'deactivated' })
      await db.update(Session, { accountId, revokedAt: IsNull() }, { revokedAt: new Date() })
    })
  }

  /** F08: sem volta. Apaga dados e foto e desvincula os aparelhos; IP e datas ficam pelo prazo legal. */
  async softDelete(accountId: string): Promise<void> {
    const key = await this.dataSource.transaction(async (db) => {
      const { avatarAssetId } = await this.lockActive(db, accountId)
      const now = new Date()
      await db.update(
        Account,
        { id: accountId },
        { status: 'deleted', deletedAt: now, handle: null, displayName: null, avatarAssetId: null, badgeCodeHash: null },
      )
      await db.update(Session, { accountId, revokedAt: IsNull() }, { revokedAt: now })
      await db.update(Session, { accountId }, { deviceId: null })
      return avatarAssetId ? this.media.discard(db, avatarAssetId) : null
    })
    if (key) await this.media.deleteObject(key)
  }

  /** Trava a linha até o commit: operações concorrentes na mesma conta entram em fila. */
  private async lockActive(db: EntityManager, accountId: string): Promise<Account> {
    const account = await this.lock(db, accountId)
    if (account?.status !== 'active') throw new UnauthorizedException()
    return account
  }
}
