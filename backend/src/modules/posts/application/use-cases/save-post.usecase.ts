import { ConflictException, Injectable } from '@nestjs/common';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import type {
  Post,
  PostKeyDto,
  SavePostDto,
} from '../../presentation/dtos/post.dto';
@Injectable()
export class SavePostUseCase {
  constructor(private readonly repository: PostsRepository) {}
  async execute(input: { key: PostKeyDto; data: SavePostDto }): Promise<Post> {
    return this.repository.mutate(
      input.key.site,
      input.key.slug,
      (existing) => {
        if (existing?.editorial)
          throw new ConflictException(
            'Este post usa formato editorial completo. Atualize pela rota /editorial para preservar todos os campos.',
          );
        const now = new Date().toISOString();
        // Toda gravação vira rascunho. Publicação é sempre uma operação explícita.
        return {
          ...input.key,
          ...input.data,
          status: 'draft',
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          publishedAt: existing?.publishedAt ?? null,
        };
      },
    );
  }
}
