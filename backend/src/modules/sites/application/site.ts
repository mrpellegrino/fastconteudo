import { BadRequestException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import type {
  SiteDto,
  SiteSettingsDto,
  SiteKeyDto,
} from '../presentation/dtos/site.dto';

export interface SiteRecord extends SiteSettingsDto {
  id: string;
  apiKeyHash: string | null;
  clientId: string | null;
  clientSecretHash: string | null;
  secretHash: string | null;
}

export function siteSummary(site: SiteRecord): SiteDto {
  return {
    id: site.id,
    name: site.name,
    origins: [...site.origins],
    clientId: site.clientId,
    hasSecret: !!site.secretHash,
  };
}

function normalizeOrigin(value: string): string {
  const raw = value.trim();
  if (/^https?:\/\/[^\s@\\*?#/]+\/?$/i.test(raw) && URL.canParse(raw)) {
    const url = new URL(raw);
    if (url.origin.length > 300)
      throw new BadRequestException(
        'A origem normalizada excede 300 caracteres.',
      );
    if (
      url.protocol === 'https:' ||
      ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    )
      return url.origin;
  }
  throw new BadRequestException(
    'Informe origens HTTPS sem caminho ou credenciais. HTTP é aceito apenas em localhost.',
  );
}
export function siteSettings(data: SiteSettingsDto): SiteSettingsDto {
  if (data.name.trim().length > 100)
    throw new BadRequestException('O nome do site excede 100 caracteres.');
  return {
    name: data.name.trim(),
    origins: [...new Set(data.origins.map(normalizeOrigin))],
  };
}

export function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function issueKeys(key: SiteKeyDto['key']) {
  const generate = (prefix: string) =>
    prefix + randomBytes(32).toString('base64url');
  const clientId =
    key !== 'secret' ? 'fc_id_' + randomBytes(16).toString('hex') : undefined;
  const clientSecret = clientId ? generate('fc_client_') : undefined;
  const secret = key !== 'client' ? generate('fc_write_') : undefined;
  return {
    tokens: { clientId, clientSecret, secret },
    hashes: {
      ...(clientSecret && clientId
        ? { clientId, clientSecretHash: tokenHash(clientSecret) }
        : {}),
      ...(secret ? { secretHash: tokenHash(secret) } : {}),
    },
  };
}
