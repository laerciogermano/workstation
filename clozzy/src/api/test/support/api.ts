import { ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3'
import type { Type } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test, type TestingModuleBuilder } from '@nestjs/testing'
import sharp from 'sharp'
import request from 'supertest'
import { DataSource } from 'typeorm'
import type { AccountDto } from '../../src/accounts/account.dto.js'
import { AppModule } from '../../src/app.module.js'
import { initApp } from '../../src/common/configure-app.js'
import type { SessionResponseDto } from '../../src/sessions/dto/session-response.dto.js'
import { testEnv } from './test-env.js'

export const unauthorized = { type: 'about:blank', title: 'Unauthorized', status: 401, code: 'unauthorized' }

type Options = {
  customize?: (builder: TestingModuleBuilder) => TestingModuleBuilder
  controllers?: Type[]
}

export type Auth = { Authorization: string }

export const bearer = (accessToken: string): Auth => ({ Authorization: `Bearer ${accessToken}` })

/** App real: PostgreSQL e armazenamento do compose, sem doubles. */
export async function startApp({ customize = (builder) => builder, controllers = [] }: Options = {}) {
  const module = await customize(Test.createTestingModule({ imports: [AppModule], controllers })).compile()
  const app = module.createNestApplication<NestExpressApplication>({ logger: false })
  await initApp(app)
  await app.listen(0)

  const http = () => request(app.getHttpServer())
  const db = app.get(DataSource)

  const openSession = (body: { deviceToken?: string; reactivate?: boolean } = {}) =>
    http().post('/v1/sessions').send(body)

  const enter = async (body: { deviceToken?: string; reactivate?: boolean } = {}) =>
    (await openSession(body).expect(200)).body as SessionResponseDto

  /** Aparelho novo já com sessão aberta. */
  const signUp = async () => {
    const opened = await enter()
    return { ...opened, auth: bearer(opened.accessToken) }
  }

  const badgeCode = async (auth: Auth) =>
    ((await http().get('/v1/me/badge').set(auth).expect(200)).body as { code: string }).code

  const enterByBadge = (body: { code: string; deviceToken?: string; reactivate?: boolean }) =>
    http().post('/v1/sessions/badge').send(body)

  const upload = (auth: Auth, data: Buffer, filename = 'avatar.jpg') =>
    http().post('/v1/me/avatar').set(auth).attach('file', data, { filename, contentType: 'image/jpeg' })

  const getMe = async (auth: Auth) => (await http().get('/v1/me').set(auth).expect(200)).body as AccountDto

  const sessionRows = (accountId: string) =>
    db.query<{ device_id: string | null; revoked_at: Date | null; expires_at: Date; ip: string | null }[]>(
      `select s.* from clozzy.sessions s join clozzy.accounts a on a.id = s.account_id
       where a.public_id = $1 order by s.id`,
      [accountId],
    )

  return {
    app,
    http,
    db,
    openSession,
    enter,
    signUp,
    badgeCode,
    enterByBadge,
    upload,
    getMe,
    sessionRows,
    close: () => app.close(),
  }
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
    credentials: { accessKeyId: testEnv.S3_ACCESS_KEY, secretAccessKey: testEnv.S3_SECRET_KEY },
  })
  const { Contents = [] } = await s3.send(
    new ListObjectsV2Command({ Bucket: testEnv.S3_BUCKET, Prefix: `avatars/${accountId}/` }),
  )
  s3.destroy()
  return Contents.flatMap((object) => object.Key ?? [])
}
