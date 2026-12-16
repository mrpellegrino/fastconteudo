import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PATH_METADATA } from '@nestjs/common/constants';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { postsPolicy } from '../modules/posts/authorization/posts.policy';
import { mediaPolicy } from '../modules/media/authorization/media.policy';
import { sitesPolicy } from '../modules/sites/authorization/sites.policy';
import { SiteAccess } from '../modules/sites/authorization/site-access';

export const Public = () => SetMetadata('public', true);

@Injectable()
export class AuthorizationService {
  private readonly token: Buffer;
  private readonly policies = new Map<
    string,
    { methods: readonly string[]; access: 'reader' | 'editor' | 'admin' }
  >(Object.entries({ ...postsPolicy, ...mediaPolicy, ...sitesPolicy }));
  constructor(private readonly sites: SiteAccess) {
    const value = process.env.ADMIN_TOKEN;
    if (!value || value.length < 32)
      throw new Error('Configure ADMIN_TOKEN com pelo menos 32 caracteres.');
    this.token = Buffer.from(value);
  }
  authorize(request: Request, resource: string): void {
    const policy = this.policies.get(resource);
    const method = request.method === 'HEAD' ? 'GET' : request.method;
    if (!policy?.methods.includes(method)) throw new ForbiddenException();
    const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('Credencial inválida.');
    const site = request.params.site ?? request.query.site;
    if (policy.access === 'reader') {
      if (
        typeof site !== 'string' ||
        !this.sites.matches(site, 'apiKey', token)
      )
        throw new UnauthorizedException('Credencial inválida.');
      const origin = request.headers.origin;
      if (origin !== undefined && !this.sites.origins(site).includes(origin))
        throw new ForbiddenException('Origem não autorizada.');
      return;
    }
    const supplied = Buffer.from(token);
    if (
      supplied.length === this.token.length &&
      timingSafeEqual(supplied, this.token)
    ) {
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
  canActivate(context: ExecutionContext): boolean {
    if (
      this.reflector.getAllAndOverride<boolean>('public', [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    this.authorization.authorize(
      context.switchToHttp().getRequest<Request>(),
      this.reflector.get<string>(PATH_METADATA, context.getClass()),
    );
    return true;
  }
}
