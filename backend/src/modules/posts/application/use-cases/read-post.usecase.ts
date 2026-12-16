import { Injectable, NotFoundException } from '@nestjs/common';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import type { Post, PostKeyDto } from '../../presentation/dtos/post.dto';
@Injectable()
export class ReadPostUseCase {
  constructor(private readonly repository: PostsRepository) {}
  async execute(input: {
    key: PostKeyDto;
    publicOnly: boolean;
  }): Promise<Post> {
    const post = await this.repository.find(input.key.site, input.key.slug);
    if (!post || (input.publicOnly && post.status !== 'published'))
      throw new NotFoundException();
    return post;
  }
}
