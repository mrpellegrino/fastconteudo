import { Module } from '@nestjs/common';
import { MediaStorage } from './infrastructure/media.storage';
import { UploadMediaUseCase } from './application/upload-media.usecase';
import { VerifyImagesUseCase } from './application/verify-images.usecase';
import {
  MediaController,
  UploadMediaController,
} from './presentation/controllers/media.controller';
@Module({
  controllers: [MediaController, UploadMediaController],
  providers: [MediaStorage, UploadMediaUseCase, VerifyImagesUseCase],
  exports: [VerifyImagesUseCase],
})
export class MediaModule {}
