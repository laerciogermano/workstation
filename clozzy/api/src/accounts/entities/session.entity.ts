import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { Account } from './account.entity'

@Entity({ schema: 'clozzy', name: 'sessions' })
export class Session {
  @PrimaryGeneratedColumn('identity', { type: 'bigint', generatedIdentity: 'ALWAYS' })
  id!: string

  @Column({ name: 'public_id', type: 'uuid' })
  publicId!: string

  @Column({ name: 'account_id', type: 'bigint' })
  accountId!: string

  @ManyToOne(() => Account)
  @JoinColumn({ name: 'account_id' })
  account?: Account

  /** SHA-256 do cookie de aparelho; null = desvinculado (conta excluída). */
  @Column({ name: 'device_token_hash', type: 'bytea', nullable: true })
  deviceTokenHash!: Buffer | null

  /** SHA-256 do cookie de sessão. */
  @Column({ name: 'session_token_hash', type: 'bytea' })
  sessionTokenHash!: Buffer

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent!: string | null

  @Column({ type: 'inet', nullable: true })
  ip!: string | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @Column({ name: 'last_seen_at', type: 'timestamptz', default: () => 'now()' })
  lastSeenAt!: Date

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt!: Date | null
}
