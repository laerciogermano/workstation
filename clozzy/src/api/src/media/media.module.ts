import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module.js'
import { ImageProcessor } from './image.processor.js'
import { MediaService } from './media.service.js'

@Module({
  imports: [StorageModule],
  providers: [ImageProcessor, MediaService],
  exports: [MediaService],
})
export class MediaModule {}
