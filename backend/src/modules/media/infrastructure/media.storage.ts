import { Injectable } from '@nestjs/common';
import { mkdir, writeFile, rename, unlink, readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve, join } from 'node:path';
@Injectable()
export class MediaStorage {
  readonly directory = resolve(process.env.DATA_DIR ?? './data', 'media');
  async read(name: string): Promise<Buffer> {
    return readFile(join(this.directory, name));
  }
  async put(name: string, bytes: Buffer): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    const temporary = join(this.directory, `${randomUUID()}.tmp`);
    try {
      await writeFile(temporary, bytes, { flag: 'wx', flush: true });
      await rename(temporary, join(this.directory, name));
    } finally {
      await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
      });
    }
  }
}
