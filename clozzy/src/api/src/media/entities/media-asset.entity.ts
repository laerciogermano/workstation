import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity({ schema: 'clozzy', name: 'media_assets' })
export class MediaAsset {
  @PrimaryGeneratedColumn('identity', { type: 'bigint', generatedIdentity: 'ALWAYS' })
  id: string

  @Column({ name: 'public_id', type: 'uuid', default: () => 'uuidv7()' })
  publicId: string

  @Column({ name: 'account_id', type: 'bigint' })
  accountId: string

  @Column({ type: 'text' })
  kind: 'avatar'

  @Column({ name: 'storage_key', type: 'text' })
  storageKey: string

  @Column({ name: 'mime_type', type: 'text' })
  mimeType: string

  @Column({ name: 'byte_size', type: 'bigint' })
  byteSize: string

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null
}
