import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Session } from '../accounts/entities/session.entity'
import { BadgeCodeService } from './badge-code'
import { SecretToken } from './secret-token'
import { SessionGuard } from './session.guard'

@Module({
  imports: [TypeOrmModule.forFeature([Session])],
  providers: [SecretToken, BadgeCodeService, SessionGuard],
  exports: [SecretToken, BadgeCodeService, SessionGuard, TypeOrmModule],
})
export class AuthModule {}
