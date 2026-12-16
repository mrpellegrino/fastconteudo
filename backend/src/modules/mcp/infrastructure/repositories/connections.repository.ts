import { Injectable, OnModuleInit } from '@nestjs/common';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import type { JSONFile } from 'lowdb/node';
import { z } from 'zod';
import {
  connectionSchema,
  type Connection,
} from '../../application/connection';

const registry = z.strictObject({
  schemaVersion: z.literal(1),
  connections: z.array(connectionSchema),
});

@Injectable()
export class ConnectionsRepository implements OnModuleInit {
  private file!: JSONFile<z.infer<typeof registry>>;
  private current = new Map<string, Connection>();
  private queue: Promise<unknown> = Promise.resolve();

  async onModuleInit() {
    const { JSONFile } = await import('lowdb/node');
    const dir = resolve(process.env.DATA_DIR ?? './data');
    await mkdir(dir, { recursive: true });
    const path = join(dir, 'mcp-connections.json');
    this.file = new JSONFile(path);
    const stored = await this.file.read();
    if (stored === null && !existsSync(path)) return;
    const data = registry.safeParse(stored);
    if (!data.success)
      throw new Error('Cadastro de conexões MCP inválido. Confira o backup.');
    for (const row of data.data.connections) {
      if (this.current.has(row.id)) throw new Error('Conexão MCP duplicada.');
      this.current.set(row.id, row);
    }
  }

  list(site: string) {
    return Array.from(this.current.values())
      .filter((row) => row.site === site)
      .map((row) => structuredClone(row))
      .reverse();
  }

  find(id: string) {
    return structuredClone(this.current.get(id));
  }

  // Serializa ativação, uso e revogação. Só divulga o novo estado após persistir.
  mutate(id: string, update: (current: Connection | undefined) => Connection) {
    const operation = this.queue.then(async () => {
      const value = update(this.find(id));
      const next = new Map(this.current);
      next.set(id, value);
      await this.file.write({
        schemaVersion: 1,
        connections: [...next.values()],
      });
      this.current = next;
      return structuredClone(value);
    });
    this.queue = operation.catch(() => undefined);
    return operation;
  }
}
