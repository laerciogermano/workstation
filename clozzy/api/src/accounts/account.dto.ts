import { ApiProperty } from '@nestjs/swagger'

export class AvatarDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ description: 'GET assinada, TTL 1 h' }) url!: string
}

/** Contrato de docs/backend/endpoints-conta-simplificada.md. */
export class AccountDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ type: String, nullable: true }) handle!: string | null
  @ApiProperty({ type: String, nullable: true }) displayName!: string | null
  /** Os demais status não autenticam. */
  @ApiProperty({ enum: ['active'] }) status!: 'active'
  @ApiProperty({ type: AvatarDto, nullable: true }) avatar!: AvatarDto | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
}
