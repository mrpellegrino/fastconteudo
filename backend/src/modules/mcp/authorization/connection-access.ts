import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { tokenHash } from '../../sites/application/site';
import { SiteAccess } from '../../sites/authorization/site-access';
import { ConnectionsRepository } from '../infrastructure/repositories/connections.repository';
import { status, type Connection } from '../application/connection';

export type McpPrincipal = {
  site: string;
  access: Connection['access'];
  token: string;
};

export function matchesHash(hash: string | null, value: string) {
  return (
    !!hash &&
    timingSafeEqual(
      Buffer.from(hash, 'hex'),
      Buffer.from(tokenHash(value), 'hex'),
    )
  );
}

@Injectable()
export class ConnectionAccess {
  constructor(
    private readonly repository: ConnectionsRepository,
    private readonly sites: SiteAccess,
  ) {}

  async authenticate(
    token: string,
    scope?: { site: string; write: boolean },
  ): Promise<McpPrincipal> {
    const id = /^fc_mcp_([a-f0-9-]{36})_[A-Za-z0-9_-]{43}$/.exec(token)?.[1];
    if (!id) throw new UnauthorizedException('Credencial MCP inválida.');
    const requireActive = (row: Connection | undefined) => {
      if (
        !row ||
        status(row) !== 'active' ||
        !matchesHash(row.tokenHash, token) ||
        !this.sites.exists(row.site) ||
        (scope && scope.site !== row.site)
      ) {
        throw new UnauthorizedException(
          'Conexão MCP inválida, revogada ou expirada.',
        );
      }
      if (scope?.write && row.access !== 'write')
        throw new ForbiddenException(
          'Esta conexão permite apenas leitura e validação.',
        );
      return row;
    };
    const connection = requireActive(this.repository.find(id));
    // Evite regravar o arquivo em cada chamada HTTP da mesma interação.
    if (
      !connection.lastUsedAt ||
      Date.now() - Date.parse(connection.lastUsedAt) >= 60_000
    ) {
      await this.repository.mutate(id, (row) => ({
        ...requireActive(row),
        lastUsedAt: new Date().toISOString(),
      }));
    }
    return { site: connection.site, access: connection.access, token };
  }
}
