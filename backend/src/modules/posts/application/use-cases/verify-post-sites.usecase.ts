import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { SiteAccess } from '../../../sites/authorization/site-access';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';

@Injectable()
export class VerifyPostSitesUseCase implements OnApplicationBootstrap {
  constructor(
    private readonly posts: PostsRepository,
    private readonly sites: SiteAccess,
  ) {}

  onApplicationBootstrap(): Promise<void> {
    return this.execute();
  }

  execute(): Promise<void> {
    for (const id of this.posts.siteIds()) {
      if (!this.sites.exists(id)) {
        throw new Error(
          'Post sem site cadastrado. Restaure posts.json e sites.json do mesmo backup.',
        );
      }
    }
    return Promise.resolve();
  }
}
