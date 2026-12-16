import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { postsPolicy } from '../modules/posts/authorization/posts.policy';
import { mediaPolicy } from '../modules/media/authorization/media.policy';

export const Public = () => SetMetadata('public', true);

@Injectable()
export class AuthorizationService {
  private readonly token: Buffer;
  private readonly policies = { ...postsPolicy, ...mediaPolicy };
  constructor() {
    const value = process.env.ADMIN_TOKEN;
    if (!value || value.length < 32)
      throw new Error('Configure ADMIN_TOKEN com pelo menos 32 caracteres.');
    this.token = Buffer.from(value);
  }
  authorize(request: Request): void {
    const supplied = Buffer.from(
      request.headers.authorization?.match(/^Bearer (.+)$/i)?.[1] ?? '',
    );
    if (
      supplied.length !== this.token.length ||
      !timingSafeEqual(supplied, this.token)
    )
      throw new UnauthorizedException('Credencial inválida.');
    const resource = request.path.split('/')[2];
    const actions = this.policies[resource];
    if (!actions?.includes(request.method)) throw new ForbiddenException();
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
    this.authorization.authorize(context.switchToHttp().getRequest<Request>());
    return true;
  }
}
