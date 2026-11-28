import { ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test, type TestingModuleBuilder } from '@nestjs/testing'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import request from 'supertest'
import { DataSource } from 'typeorm'
import type { AccountDto } from '../../src/accounts/account.dto'
import { AppModule } from '../../src/app.module'
import { configureApp } from '../../src/common/configure-app'
import type { SessionResponseDto } from '../../src/sessions/dto/session-response.dto'
import { testEnv } from './test-env'

export const unauthorized = { error: { code: 'unauthorized', message: 'Não autorizado.' } }

/** App real: PostgreSQL e MinIO do compose, sem doubles. */
export async function startApp(customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (b) => b) {
  const module = await customize(Test.createTestingModule({ imports: [AppModule] })).compile()
  const app = module.createNestApplication<NestExpressApplication>({ logger: false })
  configureApp(app)
  await app.listen(0)

  const http = () => request(app.getHttpServer())
  const db = app.get(DataSource)

  const openSession = (clientUuid: string, reactivate?: boolean) =>
    http().post('/v1/sessions').send({ clientUuid, reactivate })

  /** Aparelho novo já com sessão aberta. */
  const signUp = async () => {
    const clientUuid = randomUUID()
    const body = (await openSession(clientUuid).expect(200)).body as SessionResponseDto
    const auth = { Authorization: `Bearer ${body.accessToken}` }
    return { clientUuid, auth, ...body }
  }

  const upload = (auth: Record<string, string>, data: Buffer, filename = 'avatar.jpg') =>
    http().post('/v1/me/avatar').set(auth).attach('file', data, { filename, contentType: 'image/jpeg' })

  const getMe = async (auth: Record<string, string>) =>
    (await http().get('/v1/me').set(auth).expect(200)).body as AccountDto

  return { app, http, db, openSession, signUp, upload, getMe, close: () => app.close() }
}

export type Api = Awaited<ReturnType<typeof startApp>>

export const photo = (format: 'jpeg' | 'png' | 'webp' = 'jpeg') =>
  sharp({ create: { width: 800, height: 600, channels: 3, background: '#7c48c4' } })
    .toFormat(format)
    .toBuffer()

export async function storedKeys(accountId: string): Promise<string[]> {
  const s3 = new S3Client({
    endpoint: testEnv.S3_ENDPOINT,
    region: 'us-east-1',
    forcePathStyle: true,
    credentials: { accessKeyId: testEnv.S3_ACCESS_KEY as string, secretAccessKey: testEnv.S3_SECRET_KEY as string },
  })
  const { Contents = [] } = await s3.send(
    new ListObjectsV2Command({ Bucket: testEnv.S3_BUCKET, Prefix: `avatars/${accountId}/` }),
  )
  s3.destroy()
  return Contents.map((object) => object.Key as string)
}
