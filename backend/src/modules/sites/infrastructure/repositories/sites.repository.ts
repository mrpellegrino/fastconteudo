import { Injectable, OnModuleInit } from '@nestjs/common';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { JSONFile } from 'lowdb/node';
import { z } from 'zod';
import type { SiteRecord } from '../../application/site';
import { sitePattern } from '../../presentation/dtos/site.dto';

const hash = z
  .string()
  .regex(/^[a-f0-9]{64}$/)
  .nullable();
const legacySite = z
  .object({
    id: z.string().max(64).regex(sitePattern),
    name: z.string().min(1).max(100),
    origins: z.array(z.string().max(300)).max(20),
    apiKeyHash: hash,
    secretHash: hash,
  })
  .strict();
const siteSchema = legacySite
  .extend({
    clientId: z
      .string()
      .regex(/^fc_id_[a-f0-9]{32}$/)
      .nullable(),
    clientSecretHash: hash,
  })
  .refine((site) => !!site.clientId === !!site.clientSecretHash);
const schema = z
  .object({
    schemaVersion: z.literal(2),
    sites: z.array(siteSchema),
  })
  .strict();
const legacy = z
  .object({ schemaVersion: z.literal(1), sites: z.array(legacySite) })
  .strict();

function initialRegistry(): z.infer<typeof schema> {
  return {
    schemaVersion: 2,
    sites: ['PontoK', 'BiddingHand'].map((name) => ({
      id: name.toLowerCase(),
      name,
      origins: [],
      apiKeyHash: null,
      clientId: null,
      clientSecretHash: null,
      secretHash: null,
    })),
  };
}

@Injectable()
export class SitesRepository implements OnModuleInit {
  private file!: JSONFile<z.infer<typeof schema>>;
  private current = new Map<string, SiteRecord>();
  private queue: Promise<unknown> = Promise.resolve();

  async onModuleInit(): Promise<void> {
    const { JSONFile } = await import('lowdb/node');
    const directory = resolve(process.env.DATA_DIR ?? './data');
    await mkdir(directory, { recursive: true });
    const path = join(directory, 'sites.json');
    this.file = new JSONFile(path);
    const stored = await this.file.read();
    if (stored === null && existsSync(path))
      throw new Error('Cadastro de sites vazio. Confira o backup.');
    const previous = legacy.safeParse(stored);
    const parsed = schema.safeParse(
      previous.success
        ? {
            schemaVersion: 2,
            sites: previous.data.sites.map((site) => ({
              ...site,
              clientId: null,
              clientSecretHash: null,
            })),
          }
        : (stored ?? initialRegistry()),
    );
    if (!parsed.success)
      throw new Error('Cadastro de sites inválido. Confira o backup.');
    const clients = new Set<string>();
    for (const site of parsed.data.sites) {
      if (site.clientId) {
        if (clients.has(site.clientId))
          throw new Error('Client ID duplicado no banco.');
        clients.add(site.clientId);
      }
      if (this.current.has(site.id))
        throw new Error('Site duplicado no banco.');
      this.current.set(site.id, site);
    }
    if (!this.current.has('pontok') || !this.current.has('biddinghand'))
      throw new Error('Cadastro de sites incompleto. Confira o backup.');
    if (stored === null || previous.success) await this.file.write(parsed.data);
  }

  all(): SiteRecord[] {
    return structuredClone([...this.current.values()]);
  }
  find(id: string): SiteRecord | undefined {
    return structuredClone(this.current.get(id));
  }

  byClientId(clientId: string): SiteRecord | undefined {
    return structuredClone(
      [...this.current.values()].find((site) => site.clientId === clientId),
    );
  }
  mutate(
    id: string,
    update: (existing?: SiteRecord) => SiteRecord,
  ): Promise<SiteRecord> {
    const operation = this.queue.then(async () => {
      const site = update(this.find(id));
      const next = new Map(this.current);
      next.set(id, site);
      // A autorização só enxerga a nova versão após a troca atômica do arquivo.
      await this.file.write({ schemaVersion: 2, sites: [...next.values()] });
      this.current = next;
      return structuredClone(site);
    });
    this.queue = operation.catch(() => undefined);
    return operation;
  }
}
