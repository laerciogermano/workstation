import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsBoolean, IsString, MaxLength, ValidateIf } from 'class-validator'

const DEVICE_TOKEN_MAX = 2048

export class CreateSessionDto {
  /** Ausente, inválido ou desconhecido: nasce uma conta. */
  @ApiPropertyOptional({ maxLength: DEVICE_TOKEN_MAX })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(DEVICE_TOKEN_MAX)
  deviceToken?: string

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  reactivate?: boolean
}
