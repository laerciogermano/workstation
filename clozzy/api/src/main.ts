import { NestFactory } from '@nestjs/core'
import { ConfigService } from '@nestjs/config'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Logger } from 'nestjs-pino'
import { AppModule } from './app.module'
import { configureApp } from './common/configure-app'
import type { Env } from './common/env'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true })
  app.useLogger(app.get(Logger))
  configureApp(app)
  app.enableShutdownHooks()
  await app.listen(app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true }))
}

void bootstrap()
