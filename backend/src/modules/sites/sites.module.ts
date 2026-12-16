import { Module } from '@nestjs/common';
import { SitesRepository } from './infrastructure/repositories/sites.repository';
import { SiteAccess } from './authorization/site-access';
import { SitesController } from './presentation/controllers/sites.controller';
import { ListSitesUseCase } from './application/use-cases/list-sites.usecase';
import { CreateSiteUseCase } from './application/use-cases/create-site.usecase';
import { UpdateSiteUseCase } from './application/use-cases/update-site.usecase';
import { RotateSiteKeysUseCase } from './application/use-cases/rotate-site-keys.usecase';
import { RevokeSiteKeysUseCase } from './application/use-cases/revoke-site-keys.usecase';

@Module({
  controllers: [SitesController],
  providers: [
    SitesRepository,
    SiteAccess,
    ListSitesUseCase,
    CreateSiteUseCase,
    UpdateSiteUseCase,
    RotateSiteKeysUseCase,
    RevokeSiteKeysUseCase,
  ],
  exports: [SiteAccess],
})
export class SitesModule {}
