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
  clientSite(authorization: string): string | undefined {
    const encoded = /^Basic ([A-Za-z0-9+/]{1,200}={0,2})$/i.exec(
      authorization,
    )?.[1];
    if (!encoded) return;
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.toString('base64') !== encoded) return;
    const credentials =
      /^(fc_id_[a-f0-9]{32}):(fc_client_[a-zA-Z0-9_-]{43})$/.exec(
        bytes.toString('utf8'),
      );
    if (!credentials) return;
    const site = this.repository.byClientId(credentials[1]);
    if (!site?.clientSecretHash) return;
    if (
      timingSafeEqual(
        Buffer.from(site.clientSecretHash, 'hex'),
        Buffer.from(tokenHash(credentials[2]), 'hex'),
      )
    )
      return site.id;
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
