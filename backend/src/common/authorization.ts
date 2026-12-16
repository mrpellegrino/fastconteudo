import {
  ConnectionAccess,
  type McpPrincipal,
} from '../modules/mcp/authorization/connection-access';
import { mcpPolicy } from '../modules/mcp/authorization/mcp.policy';
import {
  BadRequestException,
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PATH_METADATA } from '@nestjs/common/constants';
import { SessionsRepository } from '../modules/auth/infrastructure/repositories/sessions.repository';
import { authPolicy } from '../modules/auth/authorization/auth.policy';
import type { Request } from 'express';
import { postsPolicy } from '../modules/posts/authorization/posts.policy';
import { mediaPolicy } from '../modules/media/authorization/media.policy';
import { sitesPolicy } from '../modules/sites/authorization/sites.policy';
import { SiteAccess } from '../modules/sites/authorization/site-access';

const readerSite = Symbol('readerSite');
const mcpAccess = Symbol('mcpAccess');
type ScopedRequest = Request & {
  [readerSite]?: string;
  [mcpAccess]?: McpPrincipal;
};
export const CurrentMcp = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<ScopedRequest>()[mcpAccess],
);
export const PublishedQuery = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<ScopedRequest>();
    return { ...request.query, site: request[readerSite] };
  },
);

export const Public = () => SetMetadata('public', true);

@Injectable()
export class AuthorizationService {
  private readonly policies = new Map<
    string,
    {
      methods: readonly string[];
      readOnlyPosts?: readonly string[];
      access: 'reader' | 'editor' | 'admin' | 'mcp';
    }
  >(
    Object.entries({
      ...authPolicy,
      ...postsPolicy,
      ...mediaPolicy,
      ...sitesPolicy,
      ...mcpPolicy,
    }),
  );
  constructor(
    private readonly sites: SiteAccess,
    private readonly sessions: SessionsRepository,
    private readonly connections: ConnectionAccess,
  ) {}
  async authorize(
    request: ScopedRequest,
    resource: string,
    route: string,
  ): Promise<void> {
    const policy = this.policies.get(resource);
    const method = request.method === 'HEAD' ? 'GET' : request.method;
    if (!policy?.methods.includes(method)) throw new ForbiddenException();
    const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    const site = request.params.site ?? request.query.site;
    if (policy.access === 'reader') {
      if (
        token &&
        typeof site === 'string' &&
        this.sites.matches(site, 'apiKey', token)
      ) {
        const origin = request.headers.origin;
        if (origin !== undefined && !this.sites.origins(site).includes(origin))
          throw new ForbiddenException('Origem não autorizada.');
        request[readerSite] = site;
        return;
      }
      const owner = this.sites.clientSite(request.headers.authorization ?? '');
      if (!owner || (site !== undefined && site !== owner))
        throw new UnauthorizedException('Credencial inválida.');
      if (request.headers.origin !== undefined)
        throw new ForbiddenException(
          'Use o Client Secret somente no servidor.',
        );
      request[readerSite] = owner;
      return;
    }
    if (!token) throw new UnauthorizedException('Credencial inválida.');
    if (policy.access === 'mcp') {
      request[mcpAccess] = await this.connections.authenticate(token);
      return;
    }
    if (this.sessions.valid(token)) {
      if (
        policy.access === 'admin' ||
        (resource === 'admin/media' && site === undefined)
      )
        return;
      if (typeof site !== 'string' || !this.sites.exists(site))
        throw new BadRequestException('Site não cadastrado.');
      return;
    }
    if (
      policy.access === 'editor' &&
      typeof site === 'string' &&
      token.startsWith('fc_mcp_')
    ) {
      if (request.headers.origin !== undefined)
        throw new ForbiddenException('Use a conexão no cliente MCP.');
      await this.connections.authenticate(token, {
        site,
        write:
          method !== 'GET' &&
          !(method === 'POST' && policy.readOnlyPosts?.includes(route)),
      });
      return;
    }
    if (
      policy.access !== 'editor' ||
      typeof site !== 'string' ||
      !this.sites.matches(site, 'secret', token)
    )
      throw new UnauthorizedException('Credencial inválida.');
    if (request.headers.origin !== undefined)
      throw new ForbiddenException(
        'Use o Secret somente no servidor ou no MCP.',
      );
  }
}

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authorization: AuthorizationService,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>('public', [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    await this.authorization.authorize(
      context.switchToHttp().getRequest<Request>(),
      this.reflector.get<string>(PATH_METADATA, context.getClass()),
      this.reflector.get<string>(PATH_METADATA, context.getHandler()),
    );
    return true;
  }
}
