import { RequestMethod } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { NestExpressApplication } from '@nestjs/platform-express'
import helmet from 'helmet'
import type { Env } from './env'

/** Ajustes HTTP compartilhados entre o boot e os testes e2e. */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService)

  app.set('trust proxy', config.get('TRUST_PROXY', { infer: true }))
  app.use(helmet())
  app.enableCors({
    origin: [config.get('WEB_ORIGIN', { infer: true })],
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    credentials: false,
  })
  app.setGlobalPrefix('v1', { exclude: [{ path: 'health', method: RequestMethod.GET }] })
}
