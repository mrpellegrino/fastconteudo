import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  StreamableFile,
} from '@nestjs/common';
import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { Public } from '../../../../common/authorization';
import { UploadMediaUseCase } from '../../application/upload-media.usecase';
import { MediaStorage } from '../../infrastructure/media.storage';
import { UploadMediaDto } from '../dtos/upload-media.dto';
@Controller('admin/media')
export class UploadMediaController {
  constructor(private readonly upload: UploadMediaUseCase) {}
  @Post() uploadFile(@Body() data: UploadMediaDto) {
    return this.upload.execute(data);
  }
}
@Controller('media')
export class MediaController {
  constructor(private readonly storage: MediaStorage) {}
  @Public()
  @Get(':name')
  async read(@Param('name') name: string): Promise<StreamableFile> {
    if (!/^[a-f0-9]{64}\.(png|jpg|webp)$/.test(name))
      throw new BadRequestException();
    const file = await open(join(this.storage.directory, name), 'r').catch(
      () => {
        throw new NotFoundException();
      },
    );
    const extension = name.split('.').pop();
    return new StreamableFile(file.createReadStream(), {
      type: extension === 'jpg' ? 'image/jpeg' : `image/${extension}`,
      disposition: 'inline',
    });
  }
}
