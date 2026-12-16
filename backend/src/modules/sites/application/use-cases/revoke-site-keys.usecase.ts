import { Injectable, NotFoundException } from '@nestjs/common';
import { SitesRepository } from '../../infrastructure/repositories/sites.repository';
import type {
  RevokeSiteKeyDto,
  SiteKeysDto,
} from '../../presentation/dtos/site.dto';
import { siteSummary } from '../site';

@Injectable()
export class RevokeSiteKeysUseCase {
  constructor(private readonly repository: SitesRepository) {}
  async execute(input: {
    id: string;
    key: RevokeSiteKeyDto['key'];
  }): Promise<SiteKeysDto> {
    const site = await this.repository.mutate(input.id, (existing) => {
      if (!existing) throw new NotFoundException('Site não encontrado.');
      return {
        ...existing,
        ...(input.key !== 'secret' ? { apiKeyHash: null } : {}),
        ...(input.key === 'client' || input.key === 'both'
          ? { clientId: null, clientSecretHash: null }
          : {}),
        ...(input.key === 'secret' || input.key === 'both'
          ? { secretHash: null }
          : {}),
      };
    });
    return { site: siteSummary(site) };
  }
}
