import { Module } from '@nestjs/common'
import { MinioAdapter } from './minio.adapter.js'
import { ObjectStorage } from './object-storage.port.js'

@Module({
  providers: [{ provide: ObjectStorage, useClass: MinioAdapter }],
  exports: [ObjectStorage],
})
export class StorageModule {}
