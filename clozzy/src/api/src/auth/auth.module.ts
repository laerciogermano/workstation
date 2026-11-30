import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Session } from '../accounts/entities/session.entity.js'
import { BadgeCodeService } from './badge-code.js'
import { SessionAuthenticator } from './session-authenticator.js'
import { SessionGuard } from './session.guard.js'
import { TokenService } from './token.service.js'

@Module({
  imports: [JwtModule.register({}), TypeOrmModule.forFeature([Session])],
  providers: [TokenService, BadgeCodeService, SessionAuthenticator, SessionGuard],
  exports: [TokenService, BadgeCodeService, SessionAuthenticator, SessionGuard, TypeOrmModule],
})
export class AuthModule {}
