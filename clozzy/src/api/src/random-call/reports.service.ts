import { ForbiddenException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import type { Env } from '../common/env.js'
import { MediaService } from '../media/media.service.js'
import type { CreateReportDto, ReportDto, ReportItemDto } from './dto/create-report.dto.js'
import { MatchRegistry } from './match-registry.js'
import { MatchmakingService } from './matchmaking.service.js'
import { RandomCallReport } from './report.entity.js'

export const REPORT_LIST_LIMIT = 100

type ListRow = { id: string; created_at: Date; evidence_key: string | null; display_name: string | null }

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

  /** RN-20: só as denúncias que a própria conta fez, da mais nova para a mais antiga. */
  async listBy(reporterId: string): Promise<ReportItemDto[]> {
    const rows = await this.reports.query<ListRow[]>(
      `select r.public_id as id, r.created_at, r.evidence_key, a.display_name
         from clozzy.random_call_reports r
         join clozzy.accounts a on a.id = r.reported_id
        where r.reporter_id = $1
        order by r.created_at desc, r.id desc
        limit $2`,
      [reporterId, REPORT_LIST_LIMIT],
    )
    return Promise.all(
      rows.map(async (row) => ({
        id: row.id,
        createdAt: row.created_at.toISOString(),
        displayName: row.display_name,
        photoUrl: row.evidence_key ? await this.media.signedUrl({ storageKey: row.evidence_key }) : null,
      })),
    )
  }

  /**
   * RN-20: apaga a denúncia e a foto. O par volta a ser possível só se não sobrar
   * outra denúncia entre os dois, de qualquer lado.
   */
  async remove(reporterId: string, publicId: string): Promise<void> {
    // a denúncia de outra conta responde como a que não existe
    const report = await this.reports.findOneBy({ publicId, reporterId })
    if (!report) throw new NotFoundException({ code: 'report_not_found' })

    await this.reports.delete({ id: report.id })
    if (report.evidenceKey) await this.media.deleteObject(report.evidenceKey)
    const stillExcluded = await this.excludedFor(reporterId)
    if (!stillExcluded.has(report.reportedId)) this.matchmaking.unblock(reporterId, report.reportedId)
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
