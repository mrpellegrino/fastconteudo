import { Injectable, NotFoundException } from '@nestjs/common';
import { SiteAccess } from '../../../sites/authorization/site-access';
import { ConnectionsRepository } from '../../infrastructure/repositories/connections.repository';
import { status } from '../connection';
import { installationGuide } from '../installation-guide';

@Injectable()
export class InstallationGuideUseCase {
  constructor(
    private readonly repository: ConnectionsRepository,
    private readonly sites: SiteAccess,
  ) {}

  execute({ id, prefixed }: { id: string; prefixed: boolean }) {
    const c = this.repository.find(id);
    if (!c || status(c) !== 'pending' || !this.sites.exists(c.site))
      throw new NotFoundException(
        'Link inválido, usado, revogado ou expirado. Gere outra instrução no painel.',
      );
    return installationGuide(c, prefixed);
  }
}
