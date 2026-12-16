import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ListSitesUseCase } from '../../application/use-cases/list-sites.usecase';
import { CreateSiteUseCase } from '../../application/use-cases/create-site.usecase';
import { UpdateSiteUseCase } from '../../application/use-cases/update-site.usecase';
import { RotateSiteKeysUseCase } from '../../application/use-cases/rotate-site-keys.usecase';
import { RevokeSiteKeysUseCase } from '../../application/use-cases/revoke-site-keys.usecase';
import {
  CreateSiteDto,
  SiteIdDto,
  SiteSettingsDto,
  SiteKeyDto,
  RevokeSiteKeyDto,
} from '../dtos/site.dto';

@Controller('admin/sites')
export class SitesController {
  constructor(
    private readonly list: ListSitesUseCase,
    private readonly create: CreateSiteUseCase,
    private readonly update: UpdateSiteUseCase,
    private readonly rotate: RotateSiteKeysUseCase,
    private readonly revoke: RevokeSiteKeysUseCase,
  ) {}
  @Get() listSites() {
    return this.list.execute();
  }
  @Post() createSite(@Body() data: CreateSiteDto) {
    return this.create.execute(data);
  }
  @Put(':site') updateSite(
    @Param() params: SiteIdDto,
    @Body() data: SiteSettingsDto,
  ) {
    return this.update.execute({ id: params.site, data });
  }
  @Post(':site/client')
  issueFirstClient(@Param() params: SiteIdDto) {
    return this.rotate.execute({
      id: params.site,
      key: 'client',
      initialClient: true,
    });
  }
  @Post(':site/rotate') rotateKeys(
    @Param() params: SiteIdDto,
    @Body() data: SiteKeyDto,
  ) {
    return this.rotate.execute({ id: params.site, key: data.key });
  }
  @Post(':site/revoke') revokeKeys(
    @Param() params: SiteIdDto,
    @Body() data: RevokeSiteKeyDto,
  ) {
    return this.revoke.execute({ id: params.site, key: data.key });
  }
}
