import { ForbiddenException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import type { Env } from '../common/env.js'
import { MediaService } from '../media/media.service.js'
import type { CreateReportDto, ReportDto } from './dto/create-report.dto.js'
import { MatchRegistry } from './match-registry.js'
import { MatchmakingService } from './matchmaking.service.js'
import { RandomCallReport } from './report.entity.js'

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(RandomCallReport) private readonly reports: Repository<RandomCallReport>,
    private readonly media: MediaService,
    private readonly registry: MatchRegistry,
    private readonly matchmaking: MatchmakingService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Quem a conta denunciou e quem a denunciou: nenhum dos dois a encontra de novo. */
  async excludedFor(accountId: string): Promise<Set<string>> {
    const rows = await this.reports.query<{ other_id: string }[]>(
      `select reported_id as other_id from clozzy.random_call_reports where reporter_id = $1
       union
       select reporter_id from clozzy.random_call_reports where reported_id = $1`,
      [accountId],
    )
    return new Set(rows.map((row) => row.other_id))
  }

  /** Grava a captura e a denúncia, separa o par para sempre e encerra a chamada. */
  async create(reporterId: string, { matchId, reason }: CreateReportDto, frame?: Buffer): Promise<ReportDto> {
    if (!this.config.get('RANDOM_CALL_ENABLED', { infer: true })) {
      throw new HttpException({ code: 'random_call_disabled' }, HttpStatus.FORBIDDEN)
    }
    const target = this.registry.reportable(matchId, reporterId)
    if (target.status === 'unknown') throw new NotFoundException({ code: 'match_not_found' })
    if (target.status !== 'ok') throw new ForbiddenException()

    const evidenceKey = frame ? await this.media.storeEvidence(matchId, frame) : null
    const report = await this.save({ matchId, reason, reporterId, reportedId: target.reportedId, evidenceKey })

    this.matchmaking.block(reporterId, target.reportedId)
    this.registry.endBetween(reporterId, target.reportedId, 'reported')
    return { id: report.publicId }
  }

  /** Sem linha no banco, a captura não fica no armazenamento. */
  private async save(data: Partial<RandomCallReport>): Promise<RandomCallReport> {
    try {
      return await this.reports.save(this.reports.create(data))
    } catch (error) {
      if (data.evidenceKey) await this.media.deleteObject(data.evidenceKey)
      throw error
    }
  }
}
