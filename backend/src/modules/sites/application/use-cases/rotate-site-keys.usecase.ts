import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SitesRepository } from '../../infrastructure/repositories/sites.repository';
import type { SiteKeyDto, SiteKeysDto } from '../../presentation/dtos/site.dto';
import { issueKeys, siteSummary } from '../site';

@Injectable()
export class RotateSiteKeysUseCase {
  constructor(private readonly repository: SitesRepository) {}
  async execute(input: {
    id: string;
    key: SiteKeyDto['key'];
    initialClient?: boolean;
  }): Promise<SiteKeysDto> {
    const { tokens, hashes } = issueKeys(input.key);
    const site = await this.repository.mutate(input.id, (existing) => {
      if (!existing) throw new NotFoundException('Site não encontrado.');
      if (input.initialClient && existing.clientId)
        throw new ConflictException('Este site já possui Client ID.');
      return {
        ...existing,
        ...hashes,
        ...(!input.initialClient && input.key !== 'secret'
          ? { apiKeyHash: null }
          : {}),
      };
    });
    return { site: siteSummary(site), ...tokens };
  }
}
