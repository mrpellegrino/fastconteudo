import { InspectEditorialUseCase } from './application/use-cases/inspect-editorial.usecase';
import { EditorialSchemaUseCase } from './application/use-cases/editorial-schema.usecase';
import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { SitesModule } from '../sites/sites.module';
import { VerifyPostSitesUseCase } from './application/use-cases/verify-post-sites.usecase';
import { PostsRepository } from './infrastructure/repositories/posts.repository';
import {
  PostsController,
  PublishedPostsController,
} from './presentation/controllers/posts.controller';
import { SavePostUseCase } from './application/use-cases/save-post.usecase';
import { ReadPostUseCase } from './application/use-cases/read-post.usecase';
import { ListPostsUseCase } from './application/use-cases/list-posts.usecase';
import { PublishPostUseCase } from './application/use-cases/publish-post.usecase';
import { SaveEditorialUseCase } from './application/use-cases/save-editorial.usecase';
@Module({
  imports: [MediaModule, SitesModule],
  controllers: [PostsController, PublishedPostsController],
  providers: [
    InspectEditorialUseCase,
    EditorialSchemaUseCase,
    SaveEditorialUseCase,
    PostsRepository,
    VerifyPostSitesUseCase,
    SavePostUseCase,
    ReadPostUseCase,
    ListPostsUseCase,
    PublishPostUseCase,
  ],
})
export class PostsModule {}
