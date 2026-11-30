import { randomUUID } from 'node:crypto'
import { Module, ValidationPipe } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { LoggerModule } from 'nestjs-pino'
import { StorageModule } from '../storage/storage.module.js'
import { validateEnv, type Env } from './env.js'
import { HealthController } from './health.controller.js'
import { ProblemFilter } from './problem.filter.js'
import { rateLimitOf, type RateLimitName } from './rate-limit.js'

const ONE_MINUTE_MS = 60_000
const REDACTED = ['req.headers.authorization', '*.deviceToken', '*.accessToken', '*.code']

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    StorageModule,
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          redact: REDACTED,
          genReqId: (_request, response) => String(response.getHeader('x-request-id') ?? randomUUID()),
          // sem cabeçalhos, IP nem query: não registrar dado pessoal nem segredo
          serializers: {
            req: (request: { id: string; method: string; url: string }) => ({
              id: request.id,
              method: request.method,
              url: request.url.split('?')[0],
            }),
            res: (response: { statusCode: number }) => ({ statusCode: response.statusCode }),
          },
          autoLogging: { ignore: (request) => request.url?.startsWith('/health/') ?? false },
        },
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const limits: Record<RateLimitName, number> = {
          global: config.get('GLOBAL_RATE_LIMIT', { infer: true }),
          sessions: config.get('SESSIONS_RATE_LIMIT', { infer: true }),
          badge: config.get('BADGE_RATE_LIMIT', { infer: true }),
        }
        return {
          throttlers: [{ ttl: ONE_MINUTE_MS, limit: (context) => limits[rateLimitOf(context)] }],
          // o guard global também alcança o socket, que tem o próprio limite (queue.join)
          skipIf: (context) => context.getType() !== 'http',
        }
      },
    }),
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: ProblemFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    },
  ],
})
export class CommonModule {}
