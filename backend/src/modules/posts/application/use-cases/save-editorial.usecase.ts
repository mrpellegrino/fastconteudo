import { assessQuality, ensurePublishable } from '../editorial-quality';
import type { QualityReport } from '../quality-rules';
import { ConflictException, Injectable } from '@nestjs/common';
import { VerifyImagesUseCase } from '../../../media/application/verify-images.usecase';
import { articleText, toSummary } from '../editorial';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import { validateEditorial, checkFormat } from '../editorial-validation';
import { checkVersion, nextTimestamp } from '../version';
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
    expectedVersion?: string;
    publishRevision?: boolean;
  }): Promise<PostSummary & { quality: QualityReport; canPublish: boolean }> {
    const editorial = await validateEditorial(
      input.key,
      input.data,
      this.verifyImages,
    );
    let quality!: QualityReport;
    const post = await this.repository.mutate(
      input.key.site,
      input.key.slug,
      (existing, posts) => {
        if (
          input.publishRevision &&
          (!input.expectedVersion || existing?.status !== 'published')
        )
          throw new ConflictException(
            'Revisão direta exige um post publicado e seu updatedAt em expectedVersion.',
          );
        checkVersion(existing, input.expectedVersion);
        checkFormat(existing, editorial);
        quality = assessQuality(input.key, editorial, posts);
        if (input.publishRevision || existing?.status === 'published')
          ensurePublishable(quality);
        if (
          existing?.editorial?.sourceOrder !== undefined &&
          editorial.sourceOrder === undefined
        )
          editorial.sourceOrder = existing.editorial.sourceOrder;
        const now = nextTimestamp(existing);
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
          status: input.publishRevision ? 'published' : 'draft',
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          publishedAt: existing?.publishedAt ?? null,
        } satisfies Post;
      },
    );
    return { ...toSummary(post), quality, canPublish: quality.canPublish };
  }
}
