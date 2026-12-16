import { ConflictException, Injectable } from '@nestjs/common';
import { SitesRepository } from '../../infrastructure/repositories/sites.repository';
import type {
  CreateSiteDto,
  SiteKeysDto,
} from '../../presentation/dtos/site.dto';
import { issueKeys, siteSettings, siteSummary } from '../site';

@Injectable()
export class CreateSiteUseCase {
  constructor(private readonly repository: SitesRepository) {}
  async execute(input: CreateSiteDto): Promise<SiteKeysDto> {
    const { tokens, hashes } = issueKeys('both');
    const site = await this.repository.mutate(input.id, (existing) => {
      if (existing)
        throw new ConflictException(
          'Este identificador de site já está cadastrado.',
        );
      return {
        id: input.id,
        ...siteSettings(input),
        apiKeyHash: null,
        clientId: null,
        clientSecretHash: null,
        secretHash: null,
        ...hashes,
      };
    });
    return { site: siteSummary(site), ...tokens };
  }
}
