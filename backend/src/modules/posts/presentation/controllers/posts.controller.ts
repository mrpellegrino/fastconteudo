import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Public } from '../../../../common/authorization';
import { SavePostUseCase } from '../../application/use-cases/save-post.usecase';
import { ReadPostUseCase } from '../../application/use-cases/read-post.usecase';
import { ListPostsUseCase } from '../../application/use-cases/list-posts.usecase';
import { PublishPostUseCase } from '../../application/use-cases/publish-post.usecase';
import { ListPostsDto, PostKeyDto, SavePostDto } from '../dtos/post.dto';
import { SaveEditorialDto } from '../dtos/editorial.dto';
import { SaveEditorialUseCase } from '../../application/use-cases/save-editorial.usecase';

@Controller('admin/posts')
export class PostsController {
  constructor(
    private readonly saveEditorial: SaveEditorialUseCase,
    private readonly save: SavePostUseCase,
    private readonly read: ReadPostUseCase,
    private readonly list: ListPostsUseCase,
    private readonly publish: PublishPostUseCase,
  ) {}
  @Put(':site/:slug/editorial')
  saveNativePost(@Param() key: PostKeyDto, @Body() data: SaveEditorialDto) {
    return this.saveEditorial.execute({ key, data });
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
  @Post(':site/:slug/publish') publishPost(@Param() key: PostKeyDto) {
    return this.publish.execute({ key, publish: true });
  }
  @Post(':site/:slug/unpublish') unpublishPost(@Param() key: PostKeyDto) {
    return this.publish.execute({ key, publish: false });
  }
}
@Public()
@Controller('api/v1/posts')
export class PublicPostsController {
  constructor(
    private readonly read: ReadPostUseCase,
    private readonly list: ListPostsUseCase,
  ) {}
  @Get()
  @Header('Cache-Control', 'public, max-age=0, must-revalidate')
  listPosts(@Query() query: ListPostsDto) {
    return this.list.execute({ query, publicOnly: true });
  }
  @Get(':site/:slug')
  @Header('Cache-Control', 'public, max-age=0, must-revalidate')
  readPost(@Param() key: PostKeyDto) {
    return this.read.execute({ key, publicOnly: true });
  }
}
