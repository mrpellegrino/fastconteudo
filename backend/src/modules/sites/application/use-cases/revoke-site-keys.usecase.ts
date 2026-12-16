import { Injectable, NotFoundException } from '@nestjs/common';
import { SitesRepository } from '../../infrastructure/repositories/sites.repository';
import type { SiteKeyDto, SiteKeysDto } from '../../presentation/dtos/site.dto';
import { siteSummary } from '../site';

@Injectable()
export class RevokeSiteKeysUseCase {
  constructor(private readonly repository: SitesRepository) {}
  async execute(input: {
    id: string;
    key: SiteKeyDto['key'];
  }): Promise<SiteKeysDto> {
    const site = await this.repository.mutate(input.id, (existing) => {
      if (!existing) throw new NotFoundException('Site não encontrado.');
      return {
        ...existing,
        ...(input.key !== 'secret' ? { apiKeyHash: null } : {}),
        ...(input.key !== 'apiKey' ? { secretHash: null } : {}),
      };
    });
    return { site: siteSummary(site) };
  }
}
