import { Injectable, NotFoundException } from '@nestjs/common';

import { SiteAccess } from '../../../sites/authorization/site-access';

import { ConnectionsRepository } from '../../infrastructure/repositories/connections.repository';
import { describeConnection } from '../connection';

@Injectable()
export class ListConnectionsUseCase {
  constructor(
    private readonly sites: SiteAccess,
    private readonly repository: ConnectionsRepository,
  ) {}

  private requireSite(site: string) {
    if (!this.sites.exists(site))
      throw new NotFoundException('Site não encontrado.');
  }
  execute({ site }: { site: string }) {
    this.requireSite(site);
    return { data: this.repository.list(site).map(describeConnection) };
  }
}
