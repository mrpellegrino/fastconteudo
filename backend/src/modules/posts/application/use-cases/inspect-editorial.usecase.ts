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
    const current = await this.repository.find(input.key.site, input.key.slug);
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
    if (editorial.format === 'pontok-v1') {
      const live = (await this.repository.all()).filter(
        (p) =>
          p.site === input.key.site &&
          p.status === 'published' &&
          p.editorial?.format === 'pontok-v1',
      );
      const missing = editorial.document.seo.related.filter(
        (slug) => !live.some((p) => p.slug === slug),
      );
      if (missing.length)
        warnings.push(
          'Relacionados sem matéria publicada: ' + missing.join(', '),
        );
      if (
        editorial.document.featured &&
        live.some(
          (p) =>
            p.slug !== input.key.slug &&
            p.editorial?.format === 'pontok-v1' &&
            p.editorial.document.featured,
        )
      )
        warnings.push('Já existe outra matéria em destaque neste site.');
    }
    const sections = 'sections' in document ? document.sections : [];
    return {
      ...input.key,
      format,
      valid: true,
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
