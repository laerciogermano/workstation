import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator'

export const REASON_MAX_LENGTH = 280

export class CreateReportDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  matchId: string

  @ApiProperty({ maxLength: REASON_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(REASON_MAX_LENGTH)
  reason: string
}

export class ReportDto {
  @ApiProperty({ format: 'uuid' }) id: string
}

/** Uma denúncia na lista de quem a fez. */
export class ReportItemDto {
  @ApiProperty({ format: 'uuid' }) id: string
  @ApiProperty({ format: 'date-time' }) createdAt: string
  @ApiProperty({ type: String, nullable: true, description: 'Nome atual da pessoa denunciada' })
  displayName: string | null
  @ApiProperty({ type: String, nullable: true, description: 'Foto da denúncia: GET assinada, válida por 1 h' })
  photoUrl: string | null
}
