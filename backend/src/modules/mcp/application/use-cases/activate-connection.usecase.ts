import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { SiteAccess } from '../../../sites/authorization/site-access';
import { tokenHash } from '../../../sites/application/site';
import { ConnectionsRepository } from '../../infrastructure/repositories/connections.repository';
import { matchesHash } from '../../authorization/connection-access';
import { status } from '../connection';

@Injectable()
export class ActivateConnectionUseCase {
  constructor(
    private readonly repository: ConnectionsRepository,
    private readonly sites: SiteAccess,
  ) {}

  async execute({ id, authorization }: { id: string; authorization?: string }) {
    const code = /^Bearer (fc_setup_[A-Za-z0-9_-]{43})$/i.exec(
      authorization ?? '',
    )?.[1];
    if (!code)
      throw new UnauthorizedException(
        'Use o código de instalação do link privado.',
      );
    const token = 'fc_mcp_' + id + '_' + randomBytes(32).toString('base64url');
    const record = await this.repository.mutate(id, (c) => {
      if (
        !c ||
        status(c) !== 'pending' ||
        !matchesHash(c.setupHash, code) ||
        !this.sites.exists(c.site)
      ) {
        throw new UnauthorizedException(
          'Código inválido, usado, expirado ou revogado. Gere outra instrução no painel.',
        );
      }
      return {
        ...c,
        setupHash: null,
        activatedAt: new Date().toISOString(),
        tokenHash: tokenHash(token),
      };
    });
    return {
      token,
      site: record.site,
      access: record.access,
      expiresAt: record.expiresAt,
    };
  }
}
