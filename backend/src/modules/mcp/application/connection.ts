import { z } from 'zod';
import { sitePattern } from '../../sites/presentation/dtos/site.dto';

const date = z.iso.datetime();
const hash = z
  .string()
  .regex(/^[0-9a-f]{64}$/)
  .nullable();
export const connectionSchema = z
  .strictObject({
    id: z.uuidv4(),
    site: z.string().max(64).regex(sitePattern),
    name: z.string().min(1).max(60),
    access: z.enum(['read', 'write']),
    createdAt: date,
    expiresAt: date,
    setupExpiresAt: date,
    activatedAt: date.nullable(),
    lastUsedAt: date.nullable(),
    revokedAt: date.nullable(),
    setupHash: hash,
    tokenHash: hash,
  })
  .refine((c) =>
    c.revokedAt
      ? !c.setupHash && !c.tokenHash
      : c.activatedAt
        ? !c.setupHash && !!c.tokenHash
        : !!c.setupHash && !c.tokenHash,
  );

export type Connection = z.infer<typeof connectionSchema>;

export function status(c: Connection, now = Date.now()) {
  if (c.revokedAt) return 'revoked';
  if (
    Date.parse(c.expiresAt) <= now ||
    (!c.activatedAt && Date.parse(c.setupExpiresAt) <= now)
  )
    return 'expired';
  return c.activatedAt ? 'active' : 'pending';
}

export function describeConnection(c: Connection) {
  const { setupHash: _setup, tokenHash: _token, ...fields } = c;
  return { ...fields, status: status(c) };
}
