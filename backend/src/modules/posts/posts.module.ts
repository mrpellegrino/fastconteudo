import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { PostsRepository } from './infrastructure/repositories/posts.repository';
import {
  PostsController,
  PublicPostsController,
} from './presentation/controllers/posts.controller';
import { SavePostUseCase } from './application/use-cases/save-post.usecase';
import { ReadPostUseCase } from './application/use-cases/read-post.usecase';
import { ListPostsUseCase } from './application/use-cases/list-posts.usecase';
import { PublishPostUseCase } from './application/use-cases/publish-post.usecase';
import { SaveEditorialUseCase } from './application/use-cases/save-editorial.usecase';
@Module({
  imports: [MediaModule],
  controllers: [PostsController, PublicPostsController],
  providers: [
    SaveEditorialUseCase,
    PostsRepository,
    SavePostUseCase,
    ReadPostUseCase,
    ListPostsUseCase,
    PublishPostUseCase,
  ],
})
export class PostsModule {}
