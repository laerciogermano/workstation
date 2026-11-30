import { ForbiddenException } from '@nestjs/common'
import { QueryFailedError, type DataSource } from 'typeorm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AccountsService } from '../accounts/accounts.service.js'
import type { Account } from '../accounts/entities/account.entity.js'
import type { Session } from '../accounts/entities/session.entity.js'
import type { BadgeCodeService } from '../auth/badge-code.js'
import type { TokenService } from '../auth/token.service.js'
import { SessionsService } from './sessions.service.js'

const past = new Date('2026-01-01T00:00:00.000Z')
const future = new Date('2100-01-01T00:00:00.000Z')
const session = (extra: Partial<Session> = {}) =>
  ({ id: '9', publicId: 'sid', accountId: '1', createdAt: past, lastSeenAt: past, expiresAt: future, ...extra }) as Session

describe('SessionsService', () => {
  const db = {
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((_entity: unknown, data: object) => data),
    save: vi.fn((data: object) => Promise.resolve(session(data))),
    update: vi.fn(),
  }
  const transaction = vi.fn((work: (manager: typeof db) => unknown) => Promise.resolve(work(db)))
  const accounts = { createImplicit: vi.fn(), lock: vi.fn(), reactivate: vi.fn(), getDto: vi.fn(), findByBadge: vi.fn() }
  const tokens = { verifyDevice: vi.fn(), signAccess: vi.fn(), signDevice: vi.fn() }
  const service = new SessionsService(
    { transaction } as unknown as DataSource,
    tokens as unknown as TokenService,
    accounts as unknown as AccountsService,
    {} as BadgeCodeService,
  )
  const claims = { sub: 'pub', did: 'did' }
  const active = { id: '1', status: 'active' } as Account

  beforeEach(() => {
    vi.clearAllMocks()
    tokens.verifyDevice.mockResolvedValue(claims)
    tokens.signAccess.mockResolvedValue('access')
    tokens.signDevice.mockResolvedValue('device')
    accounts.createImplicit.mockResolvedValue({ id: '2', status: 'active' })
    accounts.getDto.mockResolvedValue({ id: 'pub' })
    accounts.lock.mockResolvedValue(active)
    db.findOne.mockResolvedValue(session())
    db.findOneBy.mockResolvedValue(null)
  })

  it('sem token válido cria conta e sessão', async () => {
    tokens.verifyDevice.mockResolvedValue(null)
    await expect(service.open({ origin: {} })).resolves.toMatchObject({
      created: true,
      accessToken: 'access',
      deviceToken: 'device',
    })
    expect(accounts.createImplicit).toHaveBeenCalled()
  })

  it('renova a sessão ativa do aparelho e mantém o sid', async () => {
    db.findOneBy.mockResolvedValue(session())
    const opened = await service.open({ origin: {} })
    expect(opened).toMatchObject({ created: false, session: { id: 'sid' } })
    expect(db.save).not.toHaveBeenCalled()
    expect(tokens.signDevice).toHaveBeenCalledWith({ sub: 'pub', did: 'did' })
  })

  it('sessão vencida é revogada e outra nasce', async () => {
    db.findOneBy.mockResolvedValue(session({ expiresAt: past }))
    await service.open({ origin: {} })
    expect(db.update).toHaveBeenCalledWith(expect.anything(), { id: '9' }, { revokedAt: expect.any(Date) as unknown })
    expect(db.save).toHaveBeenCalled()
  })

  it('conta desativada exige reactivate', async () => {
    accounts.lock.mockResolvedValue({ id: '1', status: 'deactivated' })
    await expect(service.open({ origin: {} })).rejects.toThrow(ForbiddenException)
    await service.open({ origin: {}, reactivate: true })
    expect(accounts.reactivate).toHaveBeenCalledWith(db, '1')
  })

  it('corrida no índice único repete a transação uma vez', async () => {
    const clash = new QueryFailedError('insert', [], Object.assign(new Error('dup'), { code: '23505' }))
    transaction.mockRejectedValueOnce(clash)
    await service.open({ origin: {} })
    expect(transaction).toHaveBeenCalledTimes(2)

    transaction.mockRejectedValueOnce(clash).mockRejectedValueOnce(clash)
    await expect(service.open({ origin: {} })).rejects.toThrow('dup')
  })
})
