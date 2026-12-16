import { InspectEditorialUseCase } from '../../application/use-cases/inspect-editorial.usecase';
import { EditorialSchemaUseCase } from '../../application/use-cases/editorial-schema.usecase';
import { PublishedQuery } from '../../../../common/authorization';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { SavePostUseCase } from '../../application/use-cases/save-post.usecase';
import { ReadPostUseCase } from '../../application/use-cases/read-post.usecase';
import { ListPostsUseCase } from '../../application/use-cases/list-posts.usecase';
import { PublishPostUseCase } from '../../application/use-cases/publish-post.usecase';
import {
  ListPostsDto,
  PostKeyDto,
  SavePostDto,
  EditorialFormatDto,
  VersionDto,
} from '../dtos/post.dto';
import { SaveEditorialDto } from '../dtos/editorial.dto';
import { SaveEditorialUseCase } from '../../application/use-cases/save-editorial.usecase';

@Controller('admin/posts')
export class PostsController {
  constructor(
    private readonly inspect: InspectEditorialUseCase,
    private readonly schema: EditorialSchemaUseCase,
    private readonly saveEditorial: SaveEditorialUseCase,
    private readonly save: SavePostUseCase,
    private readonly read: ReadPostUseCase,
    private readonly list: ListPostsUseCase,
    private readonly publish: PublishPostUseCase,
  ) {}
  @Get(':site/schema/:format')
  getSchema(@Param() key: EditorialFormatDto) {
    return this.schema.execute(key);
  }
  @Post(':site/:slug/validate')
  @HttpCode(200)
  validate(@Param() key: PostKeyDto, @Body() data: SaveEditorialDto) {
    return this.inspect.execute({ key, data, preview: false });
  }
  @Post(':site/:slug/preview')
  @HttpCode(200)
  preview(@Param() key: PostKeyDto, @Body() data: SaveEditorialDto) {
    return this.inspect.execute({ key, data, preview: true });
  }
  @Post(':site/:slug/revision')
  @HttpCode(200)
  publishRevision(
    @Param() key: PostKeyDto,
    @Body() data: SaveEditorialDto,
    @Query() version: VersionDto,
  ) {
    return this.saveEditorial.execute({
      key,
      data,
      expectedVersion: version.expectedVersion,
      publishRevision: true,
    });
  }
  @Put(':site/:slug/editorial')
  saveNativePost(
    @Param() key: PostKeyDto,
    @Body() data: SaveEditorialDto,
    @Query() version: VersionDto,
  ) {
    return this.saveEditorial.execute({
      key,
      data,
      expectedVersion: version.expectedVersion,
    });
  }
  @Get() listPosts(@Query() query: ListPostsDto) {
    return this.list.execute({ query, publicOnly: false });
  }
  @Get(':site/:slug') readPost(@Param() key: PostKeyDto) {
    return this.read.execute({ key, publicOnly: false });
  }
  @Put(':site/:slug') savePost(
    @Param() key: PostKeyDto,
    @Body() data: SavePostDto,
  ) {
    return this.save.execute({ key, data });
  }
  @Post(':site/:slug/publish') publishPost(
    @Param() key: PostKeyDto,
    @Query() version: VersionDto,
  ) {
    return this.publish.execute({
      key,
      expectedVersion: version.expectedVersion,
      publish: true,
    });
  }
  @Post(':site/:slug/unpublish') unpublishPost(
    @Param() key: PostKeyDto,
    @Query() version: VersionDto,
  ) {
    return this.publish.execute({
      key,
      expectedVersion: version.expectedVersion,
      publish: false,
    });
  }
}
@Controller('api/v1/posts')
export class PublishedPostsController {
  constructor(
    private readonly read: ReadPostUseCase,
    private readonly list: ListPostsUseCase,
  ) {}
  @Get()
  listPosts(@PublishedQuery() query: ListPostsDto) {
    return this.list.execute({ query, publicOnly: true });
  }
  @Get(':site/:slug')
  readPost(@Param() key: PostKeyDto) {
    return this.read.execute({ key, publicOnly: true });
  }
}
