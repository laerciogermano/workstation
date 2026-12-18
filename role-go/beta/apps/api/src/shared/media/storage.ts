import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../env';

/** Token Nest + contrato de disco/S3. */
export abstract class StoragePort {
  abstract put(key: string, data: Buffer): Promise<void>;
  abstract remove(key: string): Promise<void>;
}

export class LocalDiskStorage extends StoragePort {
  private root(): string {
    return path.resolve(env().MEDIA_DIR);
  }

  async put(key: string, data: Buffer): Promise<void> {
    const dest = path.join(this.root(), key);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, data);
  }

  async remove(key: string): Promise<void> {
    try {
      await unlink(path.join(this.root(), key));
    } catch {
      /* arquivo já ausente */
    }
  }
}

export function mediaUrl(key: string | undefined | null): string | null {
  if (!key) return null;
  return `/media/${key.replace(/^\/+/, '')}`;
}
