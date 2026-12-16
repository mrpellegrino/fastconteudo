import { VerifyImagesUseCase } from '../../../media/application/verify-images.usecase';
import { validateEditorial } from '../editorial-validation';
import { assessQuality, ensurePublishable } from '../editorial-quality';
import { checkVersion, nextTimestamp } from '../version';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import type { Post, PostKeyDto } from '../../presentation/dtos/post.dto';
@Injectable()
export class PublishPostUseCase {
  constructor(
    private readonly repository: PostsRepository,
    private readonly verify: VerifyImagesUseCase,
  ) {}
  async execute(input: {
    key: PostKeyDto;
    publish: boolean;
    expectedVersion?: string;
  }): Promise<Post> {
    return this.repository.mutate(
      input.key.site,
      input.key.slug,
      async (existing, posts) => {
        if (!existing) throw new NotFoundException();
        checkVersion(existing, input.expectedVersion);
        if (input.publish && existing.editorial) {
          const article = await validateEditorial(
            input.key,
            existing.editorial,
            this.verify,
          );
          ensurePublishable(assessQuality(input.key, article, posts));
        }
        const now = nextTimestamp(existing);
        return {
          ...existing,
          status: input.publish ? 'published' : 'draft',
          publishedAt: input.publish
            ? (existing.publishedAt ?? now)
            : existing.publishedAt,
          updatedAt: now,
        };
      },
    );
  }
}
