import { UnauthorizedException } from '@nestjs/common'
import type { DataSource } from 'typeorm'
import type { BadgeCodeService } from '../auth/badge-code'
import type { MediaService } from '../media/media.service'
import { AccountsService } from './accounts.service'
import { Account } from './entities/account.entity'
import { Session } from './entities/session.entity'

const createdAt = new Date('2026-11-28T19:00:00.000Z')
const account = (extra: Partial<Account> = {}) =>
  ({ id: '1', publicId: 'pub', handle: null, displayName: null, status: 'active', createdAt, ...extra }) as Account

describe('AccountsService', () => {
  const db = { findOne: jest.fn(), update: jest.fn() }
  const repository = { findOne: jest.fn(), findOneByOrFail: jest.fn() }
  const dataSource = {
    transaction: (work: (manager: typeof db) => unknown) => work(db),
    getRepository: () => repository,
  }
  const media = {
    storeAvatar: jest.fn(),
    createAsset: jest.fn(),
    discard: jest.fn(),
    deleteObject: jest.fn(),
    signedUrl: jest.fn(),
  }
  const badges = { derive: () => 'AAAA-BBBB-CCCC-DDDD', hash: () => Buffer.alloc(32), normalize: (value: string) => value }
  const service = new AccountsService(
    dataSource as unknown as DataSource,
    media as unknown as MediaService,
    badges as unknown as BadgeCodeService,
  )

  beforeEach(() => {
    jest.resetAllMocks()
    repository.findOne.mockResolvedValue(account())
    repository.findOneByOrFail.mockResolvedValue(account())
    media.storeAvatar.mockResolvedValue({ storageKey: 'novo' })
    media.createAsset.mockResolvedValue('20')
    media.discard.mockResolvedValue('antigo')
  })

  it('toDto segue o contrato, sem ids internos', async () => {
    media.signedUrl.mockResolvedValue('https://url')
    await expect(service.toDto(account({ avatarAsset: { publicId: 'foto' } as Account['avatarAsset'] }))).resolves.toEqual({
      id: 'pub',
      handle: null,
      displayName: null,
      status: 'active',
      avatar: { id: 'foto', url: 'https://url' },
      createdAt: createdAt.toISOString(),
    })
  })

  it('getDto responde 401 se a conta deixou de estar ativa', async () => {
    repository.findOne.mockResolvedValue(null)
    await expect(service.getDto('1')).rejects.toThrow(UnauthorizedException)
  })

  it('troca de avatar apaga o antigo depois da transação', async () => {
    db.findOne.mockResolvedValue(account({ avatarAssetId: '10' }))
    await service.replaceAvatar('1', Buffer.alloc(1))
    expect(db.update).toHaveBeenCalledWith(Account, { id: '1' }, { avatarAssetId: '20' })
    expect(media.discard).toHaveBeenCalledWith(db, '10')
    expect(media.deleteObject.mock.calls).toEqual([['antigo']])
  })

  it('transação falhou: apaga o objeto novo (D9)', async () => {
    db.findOne.mockResolvedValue(account({ avatarAssetId: '10' }))
    db.update.mockRejectedValue(new Error('banco'))
    await expect(service.replaceAvatar('1', Buffer.alloc(1))).rejects.toThrow('banco')
    expect(media.deleteObject.mock.calls).toEqual([['novo']])
  })

  it('remover sem foto não mexe em nada', async () => {
    db.findOne.mockResolvedValue(account({ avatarAssetId: null }))
    await service.removeAvatar('1')
    expect(db.update).not.toHaveBeenCalled()
    expect(media.deleteObject).not.toHaveBeenCalled()
  })

  it('desativar revoga as sessões e mantém o hash', async () => {
    db.findOne.mockResolvedValue(account())
    await service.deactivate('1')
    expect(db.update.mock.calls).toEqual([
      [Account, { id: '1' }, { status: 'deactivated' }],
      [Session, expect.objectContaining({ accountId: '1' }), { revokedAt: expect.any(Date) as unknown }],
    ])
  })

  it('excluir limpa PII, desvincula o UUID e apaga a foto', async () => {
    db.findOne.mockResolvedValue(account({ avatarAssetId: '10' }))
    await service.softDelete('1')
    expect(db.update).toHaveBeenCalledWith(
      Account,
      { id: '1' },
      expect.objectContaining({ status: 'deleted', handle: null, displayName: null, avatarAssetId: null }),
    )
    expect(db.update).toHaveBeenCalledWith(Session, { accountId: '1' }, { deviceTokenHash: null })
    expect(media.deleteObject).toHaveBeenCalledWith('antigo')
  })

  it.each(['deactivated', 'deleted'] as const)('conta %s não pode ser alterada', async (status) => {
    db.findOne.mockResolvedValue(account({ status }))
    await expect(service.deactivate('1')).rejects.toThrow(UnauthorizedException)
    await expect(service.softDelete('1')).rejects.toThrow(UnauthorizedException)
    expect(db.update).not.toHaveBeenCalled()
  })
})
