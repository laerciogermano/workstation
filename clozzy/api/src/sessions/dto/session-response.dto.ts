import { ApiProperty } from '@nestjs/swagger'
import { AccountDto } from '../../accounts/account.dto'

export class SessionDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) lastSeenAt!: string
}

export class SessionResponseDto {
  @ApiProperty() accessToken!: string
  @ApiProperty({ enum: ['Bearer'] }) tokenType!: 'Bearer'
  @ApiProperty() expiresIn!: number
  @ApiProperty({ type: AccountDto }) account!: AccountDto
  @ApiProperty({ type: SessionDto }) session!: SessionDto
  @ApiProperty({ description: 'true = conta nova' }) created!: boolean
}
