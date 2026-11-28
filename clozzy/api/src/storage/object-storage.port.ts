/** Porta do object storage privado (lab: MinIO; qualquer S3 serve). */
export abstract class ObjectStorage {
  abstract put(key: string, body: Buffer, mimeType: string): Promise<void>
  /** Apagar chave inexistente não é erro. */
  abstract delete(key: string): Promise<void>
  abstract signedGetUrl(key: string, ttlSeconds: number): Promise<string>
}
