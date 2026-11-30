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
