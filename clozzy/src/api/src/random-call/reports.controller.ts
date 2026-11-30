import { Body, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiCreatedResponse, ApiTags } from '@nestjs/swagger'
import { CurrentAuth, type AuthContext } from '../auth/current-auth.decorator.js'
import { SessionGuard } from '../auth/session.guard.js'
import { CreateReportDto, REASON_MAX_LENGTH, ReportDto } from './dto/create-report.dto.js'
import { ReportsService } from './reports.service.js'

export const FRAME_MAX_BYTES = 2 * 1024 * 1024

@ApiTags('random-call')
@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller('random-call/reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['matchId', 'reason'],
      properties: {
        matchId: { type: 'string', format: 'uuid' },
        reason: { type: 'string', maxLength: REASON_MAX_LENGTH },
        frame: { type: 'string', format: 'binary', description: 'JPEG ou WebP, até 2 MiB' },
      },
    },
  })
  @ApiCreatedResponse({ type: ReportDto })
  // o guard roda antes: sem sessão válida o arquivo nem é lido
  @UseInterceptors(FileInterceptor('frame', { limits: { fileSize: FRAME_MAX_BYTES, files: 1, fields: 2 } }))
  create(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: CreateReportDto,
    @UploadedFile() frame?: Express.Multer.File,
  ) {
    return this.reports.create(auth.accountId, dto, frame?.buffer)
  }
}
