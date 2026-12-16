import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { MediaStorage } from '../infrastructure/media.storage';

export async function dimensions(bytes: Buffer) {
  try {
    // Limite a memória de arquivos muito comprimidos e decodifique além do cabeçalho.
    const decoder = sharp(bytes, {
      limitInputPixels: 25000000,
      failOn: 'warning',
    });
    const {
      autoOrient: { width, height },
      format,
      pages,
    } = await decoder.metadata();
    if ((pages ?? 1) !== 1 || !['png', 'jpeg', 'webp'].includes(format))
      throw new Error();
    await decoder.resize(1, 1).raw().toBuffer();
    return { width, height, extension: format === 'jpeg' ? 'jpg' : format };
  } catch {
    throw new BadRequestException(
      'Não foi possível ler a imagem. Reexporte como PNG, JPEG ou WebP estático íntegro de até 25 megapixels e envie de novo.',
    );
  }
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
      const { width, height, extension } = await dimensions(bytes);
      if (
        image.width !== width ||
        image.height !== height ||
        name !==
          createHash('sha256').update(bytes).digest('hex') + '.' + extension
      ) {
        throw new BadRequestException(
          'Arquivo ou dimensões divergentes. Confira o retorno do upload.',
        );
      }
    }
  }
}
