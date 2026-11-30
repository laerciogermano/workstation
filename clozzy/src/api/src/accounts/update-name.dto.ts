import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { Validate, ValidatorConstraint, type ValidatorConstraintInterface } from 'class-validator'

export const DISPLAY_NAME_MAX = 30

@ValidatorConstraint({ name: 'displayName' })
class DisplayNameConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (value === null) return true
    if (typeof value !== 'string') return false
    // conta caracteres como o char_length do banco, não unidades UTF-16
    return [...value].length <= DISPLAY_NAME_MAX && !/\p{Cc}/u.test(value)
  }

  defaultMessage(): string {
    return `displayName must be null or up to ${DISPLAY_NAME_MAX} characters, without control characters`
  }
}

export class UpdateNameDto {
  /** Vazio vira null. */
  @ApiProperty({ type: String, nullable: true, maxLength: DISPLAY_NAME_MAX })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value))
  @Validate(DisplayNameConstraint)
  displayName: string | null
}
