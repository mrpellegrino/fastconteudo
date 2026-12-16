import { Injectable } from '@nestjs/common';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import { feedOrder, toSummary } from '../editorial';
import type { ListPostsDto, PostList } from '../../presentation/dtos/post.dto';
@Injectable()
export class ListPostsUseCase {
  constructor(private readonly repository: PostsRepository) {}
  async execute(input: {
    query: ListPostsDto;
    publicOnly: boolean;
  }): Promise<PostList> {
    const { site, page, pageSize } = input.query;
    const posts = (await this.repository.all())
      .filter(
        (post) =>
          post.site === site &&
          (!input.query.format ||
            (post.editorial?.format ?? 'markdown') === input.query.format) &&
          (!input.publicOnly || post.status === 'published'),
      )
      .map((post) => {
        const summary = toSummary(post);
        return input.query.include === 'editorial' && post.editorial
          ? { ...summary, editorial: post.editorial }
          : summary;
      })
      .sort(feedOrder);
    return {
      data: posts.slice((page - 1) * pageSize, page * pageSize),
      meta: { page, pageSize, total: posts.length },
    };
  }
}
