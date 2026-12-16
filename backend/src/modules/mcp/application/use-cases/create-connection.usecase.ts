import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { SiteAccess } from '../../../sites/authorization/site-access';
import { tokenHash } from '../../../sites/application/site';
import { ConnectionsRepository } from '../../infrastructure/repositories/connections.repository';
import { describeConnection } from '../connection';
import type { CreateConnectionDto } from '../../presentation/dtos/connection.dto';

@Injectable()
export class CreateConnectionUseCase {
  constructor(
    private readonly sites: SiteAccess,
    private readonly repository: ConnectionsRepository,
  ) {}

  private requireSite(site: string) {
    if (!this.sites.exists(site))
      throw new NotFoundException('Site não encontrado.');
  }
  async execute({ site, data }: { site: string; data: CreateConnectionDto }) {
    this.requireSite(site);
    const now = Date.now();
    const id = randomUUID();
    const code = 'fc_setup_' + randomBytes(32).toString('base64url');
    const record = await this.repository.mutate(id, () => ({
      id,
      site,
      name: data.name.trim(),
      access: data.access,
      createdAt: new Date(now).toISOString(),
      setupExpiresAt: new Date(now + 15 * 60_000).toISOString(),
      expiresAt: new Date(now + data.days * 86_400_000).toISOString(),
      activatedAt: null,
      revokedAt: null,
      lastUsedAt: null,
      setupHash: tokenHash(code),
      tokenHash: null,
    }));
    // O fragmento não integra a requisição GET nem o caminho nos logs do proxy.
    return {
      connection: describeConnection(record),
      setupPath: 'mcp/agent/' + id + '.md#' + code,
    };
  }
}
