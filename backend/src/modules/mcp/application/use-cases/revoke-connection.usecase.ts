import { Injectable, NotFoundException } from '@nestjs/common';

import { SiteAccess } from '../../../sites/authorization/site-access';

import { ConnectionsRepository } from '../../infrastructure/repositories/connections.repository';
import { describeConnection } from '../connection';
import type { ConnectionKeyDto } from '../../presentation/dtos/connection.dto';

@Injectable()
export class RevokeConnectionUseCase {
  constructor(
    private readonly sites: SiteAccess,
    private readonly repository: ConnectionsRepository,
  ) {}

  private requireSite(site: string) {
    if (!this.sites.exists(site))
      throw new NotFoundException('Site não encontrado.');
  }
  async execute({ site, id }: ConnectionKeyDto) {
    this.requireSite(site);
    const record = await this.repository.mutate(id, (current) => {
      if (!current || current.site !== site)
        throw new NotFoundException('Conexão não encontrada.');
      return {
        ...current,
        revokedAt: current.revokedAt ?? new Date().toISOString(),
        tokenHash: null,
        setupHash: null,
      };
    });
    return describeConnection(record);
  }
}
