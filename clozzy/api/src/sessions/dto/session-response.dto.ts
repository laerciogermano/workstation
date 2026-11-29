import { ApiProperty } from '@nestjs/swagger'
import { AccountDto } from '../../accounts/account.dto'

export class SessionDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) lastSeenAt!: string
  @ApiProperty({ format: 'date-time' }) expiresAt!: string
}

export class SessionResponseDto {
  @ApiProperty({ type: AccountDto }) account!: AccountDto
  @ApiProperty({ type: SessionDto }) session!: SessionDto
  @ApiProperty({ description: 'true quando a conta nasceu nesta entrada' }) created!: boolean
}
