import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { Injectable, type OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Env } from '../common/env.js'
import { ObjectStorage } from './object-storage.port.js'

type TextKey = 'S3_ENDPOINT' | 'S3_PUBLIC_ENDPOINT' | 'S3_REGION' | 'S3_BUCKET' | 'S3_ACCESS_KEY' | 'S3_SECRET_KEY'

@Injectable()
export class MinioAdapter extends ObjectStorage implements OnModuleInit {
  private readonly bucket: string
  private readonly client: S3Client
  /** Só assina: a URL precisa de um host que o navegador alcance (D5). */
  private readonly signer: S3Client

  constructor(config: ConfigService<Env, true>) {
    super()
    const get = <K extends TextKey>(key: K): string => config.get(key, { infer: true })
    const client = (endpoint: string) =>
      new S3Client({
        endpoint,
        region: get('S3_REGION'),
        forcePathStyle: true,
        credentials: { accessKeyId: get('S3_ACCESS_KEY'), secretAccessKey: get('S3_SECRET_KEY') },
        // checksums extras do SDK não são aceitos por todo S3 compatível
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
      })
    this.bucket = get('S3_BUCKET')
    this.client = client(get('S3_ENDPOINT'))
    this.signer = client(get('S3_PUBLIC_ENDPOINT'))
  }

  /** Cria o bucket (privado por padrão) se ainda não existir. */
  async onModuleInit(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }))
    } catch (error) {
      if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 404) throw error
      try {
        await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }))
      } catch (createError) {
        // outra instância criou no meio do caminho
        if ((createError as Error).name !== 'BucketAlreadyOwnedByYou') throw createError
      }
    }
  }

  async probe(): Promise<void> {
    await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }))
  }

  async put(key: string, body: Buffer, mimeType: string): Promise<void> {
    await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: mimeType }))
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }))
  }

  signedGetUrl(key: string, ttlSeconds: number): Promise<string> {
    return getSignedUrl(this.signer, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn: ttlSeconds })
  }
}
