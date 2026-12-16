import { checkVersion, nextTimestamp } from '../version';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import type { Post, PostKeyDto } from '../../presentation/dtos/post.dto';
@Injectable()
export class PublishPostUseCase {
  constructor(private readonly repository: PostsRepository) {}
  async execute(input: {
    key: PostKeyDto;
    publish: boolean;
    expectedVersion?: string;
  }): Promise<Post> {
    return this.repository.mutate(
      input.key.site,
      input.key.slug,
      (existing) => {
        if (!existing) throw new NotFoundException();
        checkVersion(existing, input.expectedVersion);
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
