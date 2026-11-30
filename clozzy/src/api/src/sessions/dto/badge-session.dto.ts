import { ApiProperty } from '@nestjs/swagger'
import { IsString, MaxLength, MinLength } from 'class-validator'
import { CreateSessionDto } from './create-session.dto.js'

const CODE_MAX = 64

export class BadgeSessionDto extends CreateSessionDto {
  @ApiProperty({ example: '7K3M-9QXT-2HFD-W8NB', maxLength: CODE_MAX })
  @IsString()
  @MinLength(1)
  @MaxLength(CODE_MAX)
  code: string
}
