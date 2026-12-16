import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { MediaStorage } from '../infrastructure/media.storage';
import { dimensions } from './verify-images.usecase';
@Injectable()
export class UploadMediaUseCase {
  constructor(private readonly storage: MediaStorage) {}
  async execute(input: {
    base64: string;
  }): Promise<{ url: string; width: number; height: number }> {
    const bytes = Buffer.from(input.base64, 'base64');
    if (bytes.length > 5 * 1024 * 1024)
      throw new BadRequestException('Limite de 5 MB.');
    const { fileTypeFromBuffer } = await import('file-type');
    const type = await fileTypeFromBuffer(bytes).catch(() => undefined);
    if (!type || !['image/png', 'image/jpeg', 'image/webp'].includes(type.mime))
      throw new BadRequestException('Envie PNG, JPEG ou WebP.');
    const name = `${createHash('sha256').update(bytes).digest('hex')}.${type.ext}`;
    const { width, height, extension } = await dimensions(bytes);
    if (extension !== type.ext)
      throw new BadRequestException('Reexporte a imagem em um único formato.');
    await this.storage.put(name, bytes);
    return { url: `/media/${name}`, width, height };
  }
}
