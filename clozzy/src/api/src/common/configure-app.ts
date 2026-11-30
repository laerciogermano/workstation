import { randomUUID } from 'node:crypto'
import { RequestMethod } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { NestExpressApplication } from '@nestjs/platform-express'
import type { NextFunction, Request, Response } from 'express'
import helmet from 'helmet'
import type { Env } from './env.js'

const NOT_FOUND = { type: 'about:blank', title: 'Not Found', status: 404, code: 'not_found' }

/** Boot compartilhado com os testes e2e. */
export async function initApp(app: NestExpressApplication): Promise<void> {
  configureApp(app)
  await app.init()
  // o 404 do Nest só cobre o prefixo /v1: fora dele, responda no mesmo formato (D8)
  app.use((_request: Request, response: Response) => {
    response.status(404).type('application/problem+json').json(NOT_FOUND)
  })
}

/** Ajustes HTTP. Sem CORS: web e API têm a mesma origem. */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService)

  app.set('trust proxy', config.get('TRUST_PROXY', { infer: true }))
  // lab em http://localhost: HSTS e upgrade-insecure-requests fariam o navegador exigir HTTPS
  app.use(
    helmet({
      strictTransportSecurity: false,
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    }),
  )
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('X-Request-Id', randomUUID())
    next()
  })
  setApiPrefix(app)
}

export function setApiPrefix(app: NestExpressApplication): void {
  app.setGlobalPrefix('v1', {
    exclude: [
      { path: 'health/live', method: RequestMethod.GET },
      { path: 'health/ready', method: RequestMethod.GET },
    ],
  })
}
