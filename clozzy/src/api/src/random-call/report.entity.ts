import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity({ schema: 'clozzy', name: 'random_call_reports' })
export class RandomCallReport {
  @PrimaryGeneratedColumn('identity', { type: 'bigint', generatedIdentity: 'ALWAYS' })
  id: string

  @Column({ name: 'public_id', type: 'uuid', default: () => 'uuidv7()' })
  publicId: string

  /** par em memória: sem chave estrangeira */
  @Column({ name: 'match_id', type: 'uuid' })
  matchId: string

  @Column({ name: 'reporter_id', type: 'bigint' })
  reporterId: string

  @Column({ name: 'reported_id', type: 'bigint' })
  reportedId: string

  @Column({ type: 'text' })
  reason: string

  @Column({ name: 'evidence_key', type: 'text', nullable: true })
  evidenceKey: string | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date
}
