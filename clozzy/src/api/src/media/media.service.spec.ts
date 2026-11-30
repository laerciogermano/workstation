import { Logger } from '@nestjs/common'
import type { EntityManager } from 'typeorm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MediaAsset } from './entities/media-asset.entity.js'
import { MediaService } from './media.service.js'

describe('MediaService', () => {
  const storage = { probe: vi.fn(), put: vi.fn(), delete: vi.fn(), signedGetUrl: vi.fn() }
  const images = { toAvatar: vi.fn(), toEvidence: vi.fn() }
  const service = new MediaService(storage, images)

  beforeEach(() => vi.resetAllMocks())

  it('processa antes de gravar, com chave por conta', async () => {
    images.toAvatar.mockResolvedValue(Buffer.from('webp'))
    const stored = await service.storeAvatar('conta', Buffer.from('jpeg'))
    expect(stored).toMatchObject({ mimeType: 'image/webp', byteSize: 4 })
    expect(stored.storageKey).toBe(`avatars/conta/${stored.publicId}.webp`)
    expect(storage.put).toHaveBeenCalledWith(stored.storageKey, Buffer.from('webp'), 'image/webp')
  })

  it('guarda a captura da denúncia numa chave do par', async () => {
    images.toEvidence.mockResolvedValue(Buffer.from('webp'))
    const key = await service.storeEvidence('par', Buffer.from('jpeg'))
    expect(key).toMatch(/^reports\/par\/[0-9a-f-]{36}\.webp$/)
    expect(storage.put).toHaveBeenCalledWith(key, Buffer.from('webp'), 'image/webp')
  })

  it('não grava imagem recusada', async () => {
    images.toAvatar.mockRejectedValue(new Error('recusada'))
    await expect(service.storeAvatar('conta', Buffer.alloc(1))).rejects.toThrow('recusada')
    expect(storage.put).not.toHaveBeenCalled()
  })

  it('discard marca deleted_at e devolve a chave', async () => {
    const db = { findOneByOrFail: vi.fn().mockResolvedValue({ storageKey: 'k' }), update: vi.fn() }
    await expect(service.discard(db as unknown as EntityManager, '9')).resolves.toBe('k')
    expect(db.update).toHaveBeenCalledWith(expect.anything(), { id: '9' }, { deletedAt: expect.any(Date) as unknown })
    expect(storage.delete).not.toHaveBeenCalled()
  })

  it('falha ao apagar o objeto só vai para o log (D9)', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    storage.delete.mockRejectedValue(new Error('fora do ar'))
    await expect(service.deleteObject('k')).resolves.toBeUndefined()
    expect(log).toHaveBeenCalledWith(expect.stringContaining('k'))
  })

  it('URL assinada vale 1 h', async () => {
    await service.signedUrl({ storageKey: 'k' } as MediaAsset)
    expect(storage.signedGetUrl).toHaveBeenCalledWith('k', 3600)
  })
})
