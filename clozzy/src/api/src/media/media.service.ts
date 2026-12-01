import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import type { EntityManager } from 'typeorm'
import { ObjectStorage } from '../storage/object-storage.port.js'
import { MediaAsset } from './entities/media-asset.entity.js'
import { ImageProcessor } from './image.processor.js'

export const SIGNED_URL_TTL_SECONDS = 60 * 60

/** Objeto já gravado no storage, ainda sem linha no banco. */
export type StoredObject = { publicId: string; storageKey: string; mimeType: string; byteSize: number }

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name)

  constructor(
    private readonly storage: ObjectStorage,
    private readonly images: ImageProcessor,
  ) {}

  /** Processa e grava o objeto. A ordem com o banco é do `AccountsService` (D9). */
  async storeAvatar(accountPublicId: string, input: Buffer): Promise<StoredObject> {
    const body = await this.images.toAvatar(input)
    const publicId = randomUUID()
    const stored = {
      publicId,
      storageKey: `avatars/${accountPublicId}/${publicId}.webp`,
      mimeType: 'image/webp',
      byteSize: body.length,
    }
    await this.storage.put(stored.storageKey, body, stored.mimeType)
    return stored
  }

  /** Captura da denúncia: só a chave vai para a linha. */
  async storeEvidence(matchId: string, input: Buffer): Promise<string> {
    const body = await this.images.toEvidence(input)
    const storageKey = `reports/${matchId}/${randomUUID()}.webp`
    await this.storage.put(storageKey, body, 'image/webp')
    return storageKey
  }

  async createAsset(db: EntityManager, accountId: string, stored: StoredObject): Promise<string> {
    const asset = await db.save(
      db.create(MediaAsset, { ...stored, accountId, kind: 'avatar', byteSize: String(stored.byteSize) }),
    )
    return asset.id
  }

  /** Soft-delete da linha. Devolve a chave para apagar o objeto depois do commit. */
  async discard(db: EntityManager, assetId: string): Promise<string> {
    const asset = await db.findOneByOrFail(MediaAsset, { id: assetId })
    await db.update(MediaAsset, { id: assetId }, { deletedAt: new Date() })
    return asset.storageKey
  }

  /** Falha só é registrada: a resposta já não depende do objeto (D9). */
  async deleteObject(storageKey: string): Promise<void> {
    try {
      await this.storage.delete(storageKey)
    } catch (error) {
      this.logger.error(`objeto órfão no storage: ${storageKey} (${error instanceof Error ? error.message : String(error)})`)
    }
  }

  signedUrl({ storageKey }: Pick<MediaAsset, 'storageKey'>): Promise<string> {
    return this.storage.signedGetUrl(storageKey, SIGNED_URL_TTL_SECONDS)
  }
}
