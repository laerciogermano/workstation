import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm'
import { MediaAsset } from '../../media/entities/media-asset.entity.js'

export type AccountStatus = 'active' | 'deactivated' | 'deleted'

@Entity({ schema: 'clozzy', name: 'accounts' })
export class Account {
  /** bigint chega como string; nunca sai na API. */
  @PrimaryGeneratedColumn('identity', { type: 'bigint', generatedIdentity: 'ALWAYS' })
  id: string

  @Column({ name: 'public_id', type: 'uuid', default: () => 'uuidv7()' })
  publicId: string

  @Column({ type: 'text', nullable: true })
  handle: string | null

  @Column({ name: 'display_name', type: 'text', nullable: true })
  displayName: string | null

  @Column({ name: 'avatar_asset_id', type: 'bigint', nullable: true })
  avatarAssetId: string | null

  @ManyToOne(() => MediaAsset, { nullable: true })
  @JoinColumn({ name: 'avatar_asset_id' })
  avatarAsset?: Relation<MediaAsset> | null

  @Column({ type: 'text', default: 'active' })
  status: AccountStatus

  @Column({ name: 'badge_version', type: 'int', default: 1 })
  badgeVersion: number

  @Column({ name: 'badge_code_hash', type: 'bytea', nullable: true })
  badgeCodeHash: Buffer | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date

  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null
}
