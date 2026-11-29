import { ForbiddenException } from '@nestjs/common'
import type { DataSource } from 'typeorm'
import type { AccountsService } from '../accounts/accounts.service'
import { Account } from '../accounts/entities/account.entity'
import { Session } from '../accounts/entities/session.entity'
import type { BadgeCodeService } from '../auth/badge-code'
import type { SecretToken } from '../auth/secret-token'
import { SessionsService } from './sessions.service'

const past = new Date('2026-01-01T00:00:00.000Z')

describe('SessionsService', () => {
  let latest: Session | null
  let locked: Account | null
  const db = {
    findOne: jest.fn((entity: unknown) => Promise.resolve(entity === Account ? locked : latest)),
    create: jest.fn((_entity: unknown, data: object) => data),
    save: jest.fn((data: object) => Promise.resolve({ id: '9', publicId: 'sessao', createdAt: past, lastSeenAt: past, expiresAt: past, ...data })),
    update: jest.fn(),
  }
  const accounts = {
    createImplicit: jest.fn(async () => ({ id: '1', status: 'active' }) as Account),
    reactivate: jest.fn(),
    getDto: jest.fn(async () => ({
      id: 'pub',
      handle: null,
      displayName: null,
      status: 'active' as const,
      avatar: null,
      createdAt: past.toISOString(),
    })),
    findByBadge: jest.fn(),
  }
  let n = 0
  const tokens = {
    generate: jest.fn(() => `token-${n++}`),
    hash: jest.fn((value: string) => Buffer.from(value)),
  }
  const badges = { hash: jest.fn(() => Buffer.from('badge')), derive: jest.fn(), normalize: jest.fn((value: string) => value) }
  const service = new SessionsService(
    { transaction: (work: (manager: typeof db) => unknown) => work(db) } as unknown as DataSource,
    tokens as unknown as SecretToken,
    accounts as unknown as AccountsService,
    badges as unknown as BadgeCodeService,
  )

  beforeEach(() => {
    jest.clearAllMocks()
    n = 0
    latest = null
    locked = { id: '1', status: 'active' } as Account
  })

  it('sem cookie de aparelho cria a conta', async () => {
    const opened = await service.openSession(null, false, { ip: '127.0.0.1' })
    expect(accounts.createImplicit).toHaveBeenCalled()
    expect(opened.body.created).toBe(true)
    expect(opened.sessionToken).toBeTruthy()
    expect(opened.deviceToken).toBeTruthy()
  })

  it('conta desativada exige reactivate', async () => {
    latest = { id: '5', accountId: '1', revokedAt: null } as Session
    locked = { id: '1', status: 'deactivated' } as Account
    await expect(service.openSession('aparelho', false, {})).rejects.toBeInstanceOf(ForbiddenException)
  })
})
