import { assessQuality } from '../editorial-quality';
import { Injectable } from '@nestjs/common';
import { VerifyImagesUseCase } from '../../../media/application/verify-images.usecase';
import { PostsRepository } from '../../infrastructure/repositories/posts.repository';
import type { PostKeyDto } from '../../presentation/dtos/post.dto';
import { validateEditorial, checkFormat } from '../editorial-validation';
import { articleText } from '../editorial';

@Injectable()
export class InspectEditorialUseCase {
  constructor(
    private readonly repository: PostsRepository,
    private readonly verify: VerifyImagesUseCase,
  ) {}
  async execute(input: { key: PostKeyDto; data: unknown; preview: boolean }) {
    const editorial = await validateEditorial(
      input.key,
      input.data,
      this.verify,
    );
    const posts = await this.repository.all();
    const current = posts.find(
      (p) => p.site === input.key.site && p.slug === input.key.slug,
    );
    checkFormat(current, editorial);
    const { document, format, media } = editorial;
    const warnings: string[] = [];
    if (current?.status === 'published')
      warnings.push(
        'save_editorial_post retira a página do ar até publish_post. Para uma correção já autorizada, use publish_revision com o updatedAt original e mantenha a página publicada.',
      );
    if (current?.status === 'draft')
      warnings.push(
        'Existe um rascunho neste endereço. Confira get_post antes de substituí-lo.',
      );
    const quality = assessQuality(input.key, editorial, posts);
    const sections = 'sections' in document ? document.sections : [];
    return {
      ...input.key,
      format,
      valid: quality.canPublish,
      canPublish: quality.canPublish,
      quality,
      currentStatus: current?.status ?? 'absent',
      expectedVersion: current?.updatedAt ?? 'new',
      warnings,
      ...(input.preview
        ? {
            preview: {
              title: document.title,
              summary: document.summary,
              media,
              outline: sections.map((s) => ({
                title: s.title,
                blocks: s.blocks?.map((b) => b.type) ?? [],
              })),
              text: articleText(editorial),
            },
          }
        : {}),
    };
  }
}
