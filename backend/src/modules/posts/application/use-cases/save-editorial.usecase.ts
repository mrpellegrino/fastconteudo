import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { VerifyImagesUseCase } from '../../../media/application/verify-images.usecase';
import { articleText, toSummary } from '../editorial';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import { editorialSchema } from '../../presentation/dtos/editorial.dto';
import type {
  Post,
  PostKeyDto,
  PostSummary,
} from '../../presentation/dtos/post.dto';

@Injectable()
export class SaveEditorialUseCase {
  constructor(
    private readonly repository: PostsRepository,
    private readonly verifyImages: VerifyImagesUseCase,
  ) {}
  async execute(input: {
    key: PostKeyDto;
    data: unknown;
  }): Promise<PostSummary> {
    const parsed = editorialSchema.safeParse(input.data);
    if (!parsed.success)
      throw new BadRequestException({
        message: 'Estrutura editorial inválida. Nenhum campo foi descartado.',
        issues: parsed.error.issues,
      });
    const editorial = parsed.data;
    const matchingSite =
      (input.key.site !== 'pontok' || editorial.format.startsWith('pontok-')) &&
      (input.key.site !== 'biddinghand' ||
        editorial.format === 'biddinghand-v1');
    if (
      !matchingSite ||
      ('slug' in editorial.document &&
        editorial.document.slug !== input.key.slug)
    )
      throw new BadRequestException(
        'Site/slug devem corresponder ao documento original.',
      );
    if (editorial.media)
      await this.verifyImages.execute(Object.values(editorial.media));
    const post = await this.repository.mutate(
      input.key.site,
      input.key.slug,
      (existing) => {
        if (existing && existing.editorial?.format !== editorial.format)
          throw new ConflictException(
            'O endereço já pertence a outro formato editorial.',
          );
        if (
          existing?.editorial?.sourceOrder !== undefined &&
          editorial.sourceOrder === undefined
        )
          editorial.sourceOrder = existing.editorial.sourceOrder;
        const now = new Date().toISOString();
        return {
          ...input.key,
          title: editorial.document.title,
          excerpt: editorial.document.summary,
          content: articleText(editorial),
          tags: [
            'category' in editorial.document
              ? editorial.document.category
              : 'Radar de RH',
          ],
          coverImage: editorial.media?.cover.url,
          editorial,
          status: 'draft',
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          publishedAt: existing?.publishedAt ?? null,
        } satisfies Post;
      },
    );
    return toSummary(post);
  }
}
