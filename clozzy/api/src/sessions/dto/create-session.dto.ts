import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsBoolean, IsUUID, ValidateIf } from 'class-validator'

export class CreateSessionDto {
  @ApiProperty({ format: 'uuid', description: 'UUID v4 do aparelho' })
  @IsUUID('4')
  clientUuid!: string

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  reactivate?: boolean
}
