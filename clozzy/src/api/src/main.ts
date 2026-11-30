import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { ConfigService } from '@nestjs/config'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Logger } from 'nestjs-pino'
import { AppModule } from './app.module.js'
import { initApp } from './common/configure-app.js'
import type { Env } from './common/env.js'

const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true })
app.useLogger(app.get(Logger))
app.enableShutdownHooks()
await initApp(app)
await app.listen(app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true }))
