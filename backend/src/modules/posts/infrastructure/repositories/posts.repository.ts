import { Injectable, OnModuleInit } from '@nestjs/common';
import { mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import type { Low } from 'lowdb';
import type { Post } from '../../presentation/dtos/post.dto';

interface Database {
  schemaVersion: number;
  posts: Post[];
}
@Injectable()
export class PostsRepository implements OnModuleInit {
  private database!: Low<Database>;
  private queue: Promise<unknown> = Promise.resolve();
  async onModuleInit(): Promise<void> {
    const { Low } = await import('lowdb');
    const { JSONFile } = await import('lowdb/node');
    const directory = resolve(process.env.DATA_DIR ?? './data');
    await mkdir(directory, { recursive: true });
    this.database = new Low(
      new JSONFile<Database>(join(directory, 'posts.json')),
      { schemaVersion: 3, posts: [] },
    );
    await this.database.read();
    if (
      ![1, 2, 3].includes(this.database.data.schemaVersion) ||
      !Array.isArray(this.database.data.posts)
    )
      throw new Error('Versão de banco incompatível.');
    // O servidor v2 rejeita o arquivo v3 em vez de publicar os posts sem autenticação.
    this.database.data.schemaVersion = 3;
    await this.database.write();
  }
  siteIds(): Set<string> {
    return new Set(this.database.data.posts.map((post) => post.site));
  }
  async all(): Promise<Post[]> {
    await this.queue;
    return structuredClone(this.database.data.posts);
  }
  async find(site: string, slug: string): Promise<Post | undefined> {
    await this.queue;
    const result = this.database.data.posts.find(
      (post) => post.site === site && post.slug === slug,
    );
    return result && structuredClone(result);
  }
  async mutate(
    site: string,
    slug: string,
    update: (
      existing: Post | undefined,
      posts: readonly Post[],
    ) => Post | Promise<Post>,
  ): Promise<Post> {
    const operation = this.queue.then(async () => {
      const previous = structuredClone(this.database.data);
      const index = this.database.data.posts.findIndex(
        (post) => post.site === site && post.slug === slug,
      );
      const post = await update(
        index < 0
          ? undefined
          : structuredClone(this.database.data.posts[index]),
        previous.posts,
      );
      if (index < 0) this.database.data.posts.push(post);
      else this.database.data.posts[index] = post;
      try {
        await this.database.write();
      } catch (error) {
        this.database.data = previous;
        throw error;
      }
      return structuredClone(post);
    });
    this.queue = operation.catch(() => undefined);
    return operation;
  }
}
