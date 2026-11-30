import { CreateBucketCommand, DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { ConfigService } from '@nestjs/config'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import type { Env } from '../common/env.js'
import { MinioAdapter } from './minio.adapter.js'

const env: Record<string, string> = {
  S3_ENDPOINT: 'http://minio:9000',
  S3_PUBLIC_ENDPOINT: 'https://media.exemplo.test',
  S3_REGION: 'us-east-1',
  S3_BUCKET: 'bucket',
  S3_ACCESS_KEY: 'key',
  S3_SECRET_KEY: 'secret',
}

describe('MinioAdapter', () => {
  const adapter = new MinioAdapter({ get: (key: string) => env[key] } as unknown as ConfigService<Env, true>)
  let send: MockInstance<(command: object) => Promise<object>>

  beforeEach(() => {
    send = vi.spyOn(S3Client.prototype, 'send')
    send.mockImplementation(() => Promise.resolve({}))
  })

  afterEach(() => vi.restoreAllMocks())

  const commands = () => send.mock.calls.map(([command]) => command as { input: object })

  it('grava e apaga no bucket configurado', async () => {
    await adapter.put('a/b.webp', Buffer.from('x'), 'image/webp')
    await adapter.delete('a/b.webp')
    const [put, remove] = commands()
    expect(put).toBeInstanceOf(PutObjectCommand)
    expect(put?.input).toMatchObject({ Bucket: 'bucket', Key: 'a/b.webp', ContentType: 'image/webp' })
    expect(remove).toBeInstanceOf(DeleteObjectCommand)
  })

  it('assina a URL com o endpoint público e o TTL (D5)', async () => {
    const url = new URL(await adapter.signedGetUrl('a/b.webp', 3600))
    expect(url.origin).toBe('https://media.exemplo.test')
    expect(url.pathname).toBe('/bucket/a/b.webp')
    expect(url.searchParams.get('X-Amz-Expires')).toBe('3600')
    expect(url.searchParams.has('X-Amz-Signature')).toBe(true)
  })

  it('não recria bucket existente', async () => {
    await adapter.onModuleInit()
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('cria o bucket que falta', async () => {
    send.mockImplementationOnce(() => Promise.reject(Object.assign(new Error(), { $metadata: { httpStatusCode: 404 } })))
    await adapter.onModuleInit()
    expect(commands()[1]).toBeInstanceOf(CreateBucketCommand)
  })

  it('falha o boot quando o storage recusa o acesso', async () => {
    send.mockImplementationOnce(() => Promise.reject(Object.assign(new Error('negado'), { $metadata: { httpStatusCode: 403 } })))
    await expect(adapter.onModuleInit()).rejects.toThrow('negado')
  })
})
