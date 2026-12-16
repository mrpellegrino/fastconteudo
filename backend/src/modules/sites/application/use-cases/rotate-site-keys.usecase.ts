import { Injectable, NotFoundException } from '@nestjs/common';
import { SitesRepository } from '../../infrastructure/repositories/sites.repository';
import type { SiteKeyDto, SiteKeysDto } from '../../presentation/dtos/site.dto';
import { issueKeys, siteSummary } from '../site';

@Injectable()
export class RotateSiteKeysUseCase {
  constructor(private readonly repository: SitesRepository) {}
  async execute(input: {
    id: string;
    key: SiteKeyDto['key'];
  }): Promise<SiteKeysDto> {
    const { tokens, hashes } = issueKeys(input.key);
    const site = await this.repository.mutate(input.id, (existing) => {
      if (!existing) throw new NotFoundException('Site não encontrado.');
      return { ...existing, ...hashes };
    });
    return { site: siteSummary(site), ...tokens };
  }
}
