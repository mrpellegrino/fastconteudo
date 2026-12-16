import { Injectable } from '@nestjs/common';
import { SitesRepository } from '../../infrastructure/repositories/sites.repository';
import type { SiteDto } from '../../presentation/dtos/site.dto';
import { siteSummary } from '../site';

@Injectable()
export class ListSitesUseCase {
  constructor(private readonly repository: SitesRepository) {}
  execute(): Promise<{ data: SiteDto[] }> {
    return Promise.resolve({ data: this.repository.all().map(siteSummary) });
  }
}
