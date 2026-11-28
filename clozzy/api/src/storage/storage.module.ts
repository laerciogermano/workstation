import { Module } from '@nestjs/common'
import { MinioAdapter } from './minio.adapter'
import { ObjectStorage } from './object-storage.port'

@Module({
  providers: [{ provide: ObjectStorage, useClass: MinioAdapter }],
  exports: [ObjectStorage],
})
export class StorageModule {}
