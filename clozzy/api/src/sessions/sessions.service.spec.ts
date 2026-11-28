import { ForbiddenException } from '@nestjs/common'
import { type DataSource, QueryFailedError } from 'typeorm'
import type { AccountsService } from '../accounts/accounts.service'
import type { Account } from '../accounts/entities/account.entity'
import type { Session } from '../accounts/entities/session.entity'
import type { TokenService } from '../auth/token.service'
import { SessionsService } from './sessions.service'

const uuid = '550e8400-e29b-41d4-a716-446655440000'
const past = new Date('2026-01-01T00:00:00.000Z')

const account = (status: Account['status'] = 'active') => ({ id: '1', publicId: 'conta', status }) as Account
const session = (revokedAt: Date | null = null) =>
  ({ id: '5', publicId: 'sessao', accountId: '1', createdAt: past, lastSeenAt: past, revokedAt }) as Session

describe('SessionsService', () => {
  // `latest` = última sessão do hash; `locked` = conta travada
  let latest: Session | null
  let locked: Account | null
  const db = {
    findOne: jest.fn(),
    create: jest.fn((_: unknown, data: object) => ({ ...data })),
    save: jest.fn((data: object) => Promise.resolve({ id: '9', ...data })),
    update: jest.fn(),
  }
  const transaction = jest.fn()
  const accounts = { createImplicit: jest.fn(), reactivate: jest.fn(), getDto: jest.fn() }
  const tokens = { hashClientUuid: jest.fn(), sign: jest.fn() }
  const service = new SessionsService(
    { transaction, getRepository: () => ({ update: db.update }) } as unknown as DataSource,
    tokens as unknown as TokenService,
    accounts as unknown as AccountsService,
  )
  const open = (reactivate = false, ip = '127.0.0.1') => service.openSession(uuid, reactivate, { ip, userAgent: 'jest' })

  beforeEach(() => {
    jest.clearAllMocks()
    latest = null
    locked = account()
    db.findOne.mockImplementation((_: unknown, options: { lock?: unknown }) => Promise.resolve(options.lock ? locked : latest))
    transaction.mockImplementation((work: (manager: typeof db) => unknown) => work(db))
    accounts.createImplicit.mockResolvedValue({ id: '2', publicId: 'nova' })
    tokens.hashClientUuid.mockReturnValue(Buffer.from('hash'))
    tokens.sign.mockResolvedValue('jwt')
  })

  it('UUID novo cria conta e sessão', async () => {
    await expect(open()).resolves.toMatchObject({ accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 2592000, created: true })
    expect(db.save).toHaveBeenCalledWith(expect.objectContaining({ accountId: '2', ip: '127.0.0.1', userAgent: 'jest' }))
  })

  it('sessão ativa é reusada e atualiza last_seen_at', async () => {
    latest = session()
    const response = await open()
    expect(response).toMatchObject({ created: false, session: { id: 'sessao' } })
    expect(response.session.lastSeenAt).not.toBe(past.toISOString())
    expect(db.save).not.toHaveBeenCalled()
    expect(db.update).toHaveBeenCalled()
  })

  it('sessão revogada abre outra na mesma conta', async () => {
    latest = session(past)
    await expect(open()).resolves.toMatchObject({ created: false })
    expect(db.save).toHaveBeenCalledWith(expect.objectContaining({ accountId: '1', revokedAt: null }))
    expect(accounts.createImplicit).not.toHaveBeenCalled()
  })

  it('conta desativada sem reactivate: 403 account_deactivated', async () => {
    latest = session(past)
    locked = account('deactivated')
    const error = await open().catch((e: unknown) => e as ForbiddenException)
    expect(error).toBeInstanceOf(ForbiddenException)
    expect((error as ForbiddenException).getResponse()).toMatchObject({ code: 'account_deactivated' })
    expect(db.save).not.toHaveBeenCalled()
  })

  it('conta desativada com reactivate volta a ativa', async () => {
    latest = session(past)
    locked = account('deactivated')
    await expect(open(true)).resolves.toMatchObject({ created: false })
    expect(accounts.reactivate).toHaveBeenCalledWith(db, '1')
  })

  it('conta excluída gera conta nova', async () => {
    latest = session(past)
    locked = account('deleted')
    await expect(open()).resolves.toMatchObject({ created: true })
  })

  it('IP inválido não vai para o inet', async () => {
    await open(false, 'forjado')
    expect(db.save).toHaveBeenCalledWith(expect.objectContaining({ ip: null }))
  })

  const violation = (constraint: string) =>
    new QueryFailedError('insert', [], Object.assign(new Error('duplicate'), { code: '23505', constraint }))

  it('corrida no unique do hash: repete uma vez', async () => {
    transaction.mockRejectedValueOnce(violation('sessions_client_uuid_active_uidx'))
    await expect(open()).resolves.toMatchObject({ created: true })
    expect(transaction).toHaveBeenCalledTimes(2)
  })

  it('só repete uma vez', async () => {
    transaction.mockRejectedValue(violation('sessions_client_uuid_active_uidx'))
    await expect(open()).rejects.toThrow(QueryFailedError)
    expect(transaction).toHaveBeenCalledTimes(2)
  })

  it('outro erro não repete', async () => {
    transaction.mockRejectedValue(violation('outra'))
    await expect(open()).rejects.toThrow(QueryFailedError)
    expect(transaction).toHaveBeenCalledTimes(1)
  })

  it('sair revoga a sessão atual', async () => {
    await service.revoke('5')
    expect(db.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: '5' }),
      { revokedAt: expect.any(Date) as unknown },
    )
  })
})
