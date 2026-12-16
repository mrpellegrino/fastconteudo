import { Injectable } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { tokenHash } from '../application/site';
import { SitesRepository } from '../infrastructure/repositories/sites.repository';

@Injectable()
export class SiteAccess {
  constructor(private readonly repository: SitesRepository) {}
  exists(id: string): boolean {
    return !!this.repository.find(id);
  }
  origins(id: string): string[] {
    return this.repository.find(id)?.origins ?? [];
  }
  matches(id: string, type: 'apiKey' | 'secret', token: string): boolean {
    const site = this.repository.find(id);
    const hash = type === 'apiKey' ? site?.apiKeyHash : site?.secretHash;
    return (
      !!hash &&
      timingSafeEqual(
        Buffer.from(hash, 'hex'),
        Buffer.from(tokenHash(token), 'hex'),
      )
    );
  }
}
