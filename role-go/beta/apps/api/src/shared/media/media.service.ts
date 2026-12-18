import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import { DB, type Db, type DbOrTx } from '../db/db';
import { mediaAssets, type MediaVariants } from '../db/schema';
import { newId } from '../kernel/ids';
import { err, ok, type Result } from '../kernel/result';
import { StoragePort } from './storage';

export type MediaKind = 'avatar' | 'cover' | 'gallery';
type VariantSpec = { name: string; width: number; height: number; fit: 'cover' | 'inside' };

const SPECS: Record<MediaKind, { maxBytes: number; variants: VariantSpec[] }> = {
  avatar: { maxBytes: 5 * 1024 * 1024, variants: [{ name: 'md', width: 512, height: 512, fit: 'cover' }] },
  cover: {
    maxBytes: 8 * 1024 * 1024,
    variants: [
      { name: 'card', width: 1080, height: 1350, fit: 'cover' },
      { name: 'thumb', width: 360, height: 450, fit: 'cover' },
      { name: 'og', width: 1200, height: 630, fit: 'cover' },
    ],
  },
  gallery: {
    maxBytes: 8 * 1024 * 1024,
    variants: [
      { name: 'full', width: 1600, height: 1600, fit: 'inside' },
      { name: 'thumb', width: 400, height: 400, fit: 'cover' },
    ],
  },
};

/** Valida pelos bytes (magic numbers), nunca pela extensão. */
export function sniffImage(buf: Buffer): 'jpeg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

@Injectable()
export class MediaService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly storage: StoragePort,
  ) {}

  /**
   * Upload → validação → reencode WebP (sharp remove EXIF/GPS) → variantes.
   * Processado na própria requisição no beta (as imagens são pequenas); a fila media.process fica para o S3.
   */
  async upload(kind: MediaKind, ownerUserId: string | null, file: Buffer | undefined, db: DbOrTx = this.db): Promise<Result<{ id: string; variants: MediaVariants }>> {
    if (!file?.length) return err('MEDIA_INVALID');
    const spec = SPECS[kind];
    if (file.length > spec.maxBytes) return err('MEDIA_TOO_LARGE');
    if (!sniffImage(file)) return err('MEDIA_INVALID');
    const id = newId();
    const variants: MediaVariants = {};
    try {
      for (const v of spec.variants) {
        const out = await sharp(file, { failOn: 'error' })
          .rotate()
          .resize(v.width, v.height, { fit: v.fit, withoutEnlargement: v.fit === 'inside' })
          .webp({ quality: 82 })
          .toBuffer();
        const key = `${kind}/${id}-${v.name}.webp`;
        await this.storage.put(key, out);
        variants[v.name] = key;
      }
    } catch {
      return err('MEDIA_INVALID');
    }
    await db.insert(mediaAssets).values({ id, ownerUserId, kind, status: 'ready', variants });
    return ok({ id, variants });
  }

  async removeAsset(id: string, db: DbOrTx = this.db): Promise<void> {
    const [row] = await db.select({ variants: mediaAssets.variants }).from(mediaAssets).where(eq(mediaAssets.id, id));
    if (!row) return;
    for (const key of Object.values(row.variants)) await this.storage.remove(key);
    await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
  }
}
