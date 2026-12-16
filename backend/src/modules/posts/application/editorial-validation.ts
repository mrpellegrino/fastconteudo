import { BadRequestException, ConflictException } from '@nestjs/common';
import type { VerifyImagesUseCase } from '../../media/application/verify-images.usecase';
import {
  editorialSchema,
  type Editorial,
} from '../presentation/dtos/editorial.dto';
import type { Post, PostKeyDto } from '../presentation/dtos/post.dto';

// Estas rotas já pertencem ao índice, às capas ou às páginas fixas do PontoK.
const reservedPontoK = new Set([
  'guias',
  'regionais',
  'equipe',
  'capas',
  'pontok-ponto-digital',
  'pontok-escalas',
  'pontok-banco-de-horas',
  'pontok-relatorios',
  'pontok-agente-k',
]);

export function acceptsFormat(
  site: string,
  format: Editorial['format'],
): boolean {
  if (site === 'pontok')
    return format === 'pontok-v1' || format === 'pontok-radar-v1';
  return site !== 'biddinghand' || format === 'biddinghand-v1';
}

export function checkFormat(
  existing: Post | undefined,
  editorial: Editorial,
): void {
  if (existing && existing.editorial?.format !== editorial.format)
    throw new ConflictException(
      'O endereço já pertence a outro formato editorial.',
    );
}

export async function validateEditorial(
  key: PostKeyDto,
  data: unknown,
  verify: VerifyImagesUseCase,
): Promise<Editorial> {
  const parsed = editorialSchema.safeParse(data);
  if (!parsed.success)
    throw new BadRequestException({
      message: 'Estrutura editorial inválida. Nenhum campo foi descartado.',
      issues: parsed.error.issues.slice(0, 30),
    });
  const article = parsed.data;
  if (
    !acceptsFormat(key.site, article.format) ||
    ('slug' in article.document && article.document.slug !== key.slug)
  )
    throw new BadRequestException(
      'Site/slug devem corresponder ao documento original.',
    );
  if (
    key.site === 'pontok' &&
    article.format === 'pontok-v1' &&
    reservedPontoK.has(key.slug)
  )
    throw new BadRequestException(
      'Slug reservado pelo blog do PontoK. Escolha outro endereço.',
    );
  const images = Object.entries(article.media ?? {}).map(
    ([variant, image]) => ({ path: ['media', variant], image }),
  );
  if (article.format !== 'pontok-radar-v1') {
    let inline = 0;
    article.document.sections.forEach((section, i) =>
      section.blocks?.forEach((block, j) => {
        if (block.type !== 'image') return;
        if (++inline > 12)
          throw new BadRequestException(
            'Use até 12 imagens internas por artigo.',
          );
        images.push({
          path: [
            'document',
            'sections',
            String(i),
            'blocks',
            String(j),
            'image',
          ],
          image: block.image,
        });
      }),
    );
  }
  for (const { image, path } of images) {
    try {
      await verify.execute([image]);
    } catch (error) {
      if (!(error instanceof BadRequestException)) throw error;
      throw new BadRequestException({
        message: error.message,
        issues: [{ path, message: error.message }],
      });
    }
  }
  return article;
}
