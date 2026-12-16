import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { imageSize } from 'image-size';
import { MediaStorage } from '../infrastructure/media.storage';

export function dimensions(bytes: Buffer) {
  try {
    const { width, height } = imageSize(bytes);
    if (width && height) return { width, height };
  } catch {
    // Um cabeçalho reconhecido não garante dimensões legíveis.
  }
  throw new BadRequestException('Não foi possível ler as dimensões da imagem.');
}

type ImageReference = { url: string; width: number; height: number };

@Injectable()
export class VerifyImagesUseCase {
  constructor(private readonly storage: MediaStorage) {}
  async execute(images: ImageReference[]): Promise<void> {
    for (const image of images) {
      const name = /^\/media\/([a-f0-9]{64}\.(?:png|jpg|webp))$/.exec(
        image.url,
      )?.[1];
      if (!name) throw new BadRequestException('Endereço da imagem inválido.');
      const bytes = await this.storage
        .read(name)
        .catch((error: NodeJS.ErrnoException) => {
          if (error.code === 'ENOENT')
            throw new BadRequestException(
              'Envie a imagem antes de vincular ao artigo.',
            );
          throw error;
        });
      const { width, height } = dimensions(bytes);
      if (
        image.width !== width ||
        image.height !== height ||
        !name.startsWith(createHash('sha256').update(bytes).digest('hex'))
      ) {
        throw new BadRequestException(
          'Arquivo ou dimensões divergentes. Confira o retorno do upload.',
        );
      }
    }
  }
}
