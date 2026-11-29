import { Transform, Type } from 'class-transformer'
import { IsBoolean, IsOptional, IsString, MaxLength, MinLength, Validate, ValidateNested, ValidatorConstraint, type ValidationArguments, type ValidatorConstraintInterface } from 'class-validator'

@ValidatorConstraint({ name: 'emptyMeta', async: false })
export class EmptyMetaConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value as object).length === 0
  }

  defaultMessage(): string {
    return 'meta must be an empty object'
  }
}

@ValidatorConstraint({ name: 'displayName', async: false })
export class DisplayNameConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (value === null) return true
    if (typeof value !== 'string') return false
    if (value.length > 30) return false
    return !/[\p{Cc}]/u.test(value)
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} is invalid`
  }
}

export class JsonEnvelope {
  @Validate(EmptyMetaConstraint)
  meta!: Record<string, never>
}

export class CreateSessionBody {
  @IsOptional()
  @IsBoolean()
  reactivate?: boolean
}

export class CreateSessionDto extends JsonEnvelope {
  @ValidateNested()
  @Type(() => CreateSessionBody)
  body!: CreateSessionBody
}

export class UpdateNameBody {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @Validate(DisplayNameConstraint)
  displayName!: string | null
}

export class UpdateNameDto extends JsonEnvelope {
  @ValidateNested()
  @Type(() => UpdateNameBody)
  body!: UpdateNameBody
}

export class BadgeSessionBody {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  code!: string

  @IsOptional()
  @IsBoolean()
  reactivate?: boolean
}

export class BadgeSessionDto extends JsonEnvelope {
  @ValidateNested()
  @Type(() => BadgeSessionBody)
  body!: BadgeSessionBody
}
