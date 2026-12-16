import { ConflictException } from '@nestjs/common';
import type { Post } from '../presentation/dtos/post.dto';

// Executar dentro da fila de mutações, antes de substituir a versão lida.
export function checkVersion(post: Post | undefined, expected?: string): void {
  if (expected !== undefined && expected !== (post?.updatedAt ?? 'new'))
    throw new ConflictException(
      'O conteúdo mudou. Releia com get_post e revise a versão atual antes de continuar.',
    );
}

export function nextTimestamp(post?: Post): string {
  const previous = post ? Date.parse(post.updatedAt) : NaN;
  return new Date(
    Number.isFinite(previous) ? Math.max(Date.now(), previous + 1) : Date.now(),
  ).toISOString();
}
