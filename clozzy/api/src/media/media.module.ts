import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { ImageProcessor } from './image.processor'
import { MediaService } from './media.service'

@Module({
  imports: [StorageModule],
  providers: [ImageProcessor, MediaService],
  exports: [MediaService],
})
export class MediaModule {}
