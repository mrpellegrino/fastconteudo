import { Injectable, NotFoundException } from '@nestjs/common';
import { SitesRepository } from '../../infrastructure/repositories/sites.repository';
import type {
  SiteSettingsDto,
  SiteDto,
} from '../../presentation/dtos/site.dto';
import { siteSettings, siteSummary } from '../site';

@Injectable()
export class UpdateSiteUseCase {
  constructor(private readonly repository: SitesRepository) {}
  async execute(input: {
    id: string;
    data: SiteSettingsDto;
  }): Promise<SiteDto> {
    const site = await this.repository.mutate(input.id, (existing) => {
      if (!existing) throw new NotFoundException('Site não encontrado.');
      return { ...existing, ...siteSettings(input.data) };
    });
    return siteSummary(site);
  }
}
