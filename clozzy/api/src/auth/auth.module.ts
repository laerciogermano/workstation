import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtModule } from '@nestjs/jwt'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Session } from '../accounts/entities/session.entity'
import type { Env } from '../common/env'
import { JwtAuthGuard } from './jwt-auth.guard'
import { JwtStrategy } from './jwt.strategy'
import { TOKEN_TTL_SECONDS, TokenService } from './token.service'

@Module({
  imports: [
    TypeOrmModule.forFeature([Session]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: { algorithm: 'HS256', expiresIn: TOKEN_TTL_SECONDS },
      }),
    }),
  ],
  providers: [JwtStrategy, JwtAuthGuard, TokenService],
  exports: [JwtAuthGuard, TokenService],
})
export class AuthModule {}
