import { ApiProperty } from '@nestjs/swagger'

export class AvatarDto {
  @ApiProperty({ format: 'uuid' }) id: string
  @ApiProperty({ description: 'GET assinada, válida por 1 h' }) url: string
}

export class AccountDto {
  @ApiProperty({ format: 'uuid' }) id: string
  @ApiProperty({ type: String, nullable: true }) handle: string | null
  @ApiProperty({ type: String, nullable: true }) displayName: string | null
  /** Os demais status não autenticam. */
  @ApiProperty({ enum: ['active'] }) status: 'active'
  @ApiProperty({ type: AvatarDto, nullable: true }) avatar: AvatarDto | null
  @ApiProperty({ format: 'date-time' }) createdAt: string
}

export class BadgeDto {
  @ApiProperty({ example: '7K3M-9QXT-2HFD-W8NB' }) code: string
}
