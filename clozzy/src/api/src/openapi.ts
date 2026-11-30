import 'reflect-metadata'
import { writeFileSync } from 'node:fs'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module.js'
import { setApiPrefix } from './common/configure-app.js'

// preview: monta o grafo sem abrir banco nem armazenamento
const app = await NestFactory.create<NestExpressApplication>(AppModule, { preview: true, logger: false })
setApiPrefix(app)
const info = new DocumentBuilder().setTitle('Clozzy API').setVersion('1').addBearerAuth().build()
writeFileSync('openapi.json', `${JSON.stringify(SwaggerModule.createDocument(app, info), null, 2)}\n`)
await app.close()
