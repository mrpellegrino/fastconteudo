import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { assessQuality } from '../dist/modules/posts/application/editorial-quality.js';
import { SaveEditorialUseCase } from '../dist/modules/posts/application/use-cases/save-editorial.usecase.js';
import { PublishPostUseCase } from '../dist/modules/posts/application/use-cases/publish-post.usecase.js';
import { PostsRepository } from '../dist/modules/posts/infrastructure/repositories/posts.repository.js';
import { MediaStorage } from '../dist/modules/media/infrastructure/media.storage.js';
import {
  VerifyImagesUseCase,
  dimensions,
} from '../dist/modules/media/application/verify-images.usecase.js';
import { UploadMediaUseCase } from '../dist/modules/media/application/upload-media.usecase.js';

const { site, slug, ...example } = JSON.parse(
  await readFile(new URL('../../docs/exemplos/pontok.json', import.meta.url)),
);
const key = { site, slug };
const picture = { width: 1200, height: 800, channels: 3, background: 'blue' };
const url = '/media/' + 'a'.repeat(64) + '.webp';
function draft() {
  const data = structuredClone(example);
  data.media.cover.url = url;
  data.document.sources[0].url = 'https://www.gov.br/trabalho-e-emprego/pt-br';
  data.document.seo.related = [];
  data.document.sections[1].blocks = [
    {
      type: 'paragraph',
      text: Array.from({ length: 170 }, (_, i) => 'registro' + i).join(' '),
    },
  ];
  return data;
}
const inspect = (article, others = []) => assessQuality(key, article, others);
const errors = (report) =>
  report.issues.filter((i) => i.severity === 'error').map((i) => i.code);

test('No primeiro artigo aceite [] e nos seguintes exija até dois relacionados disponíveis no site', () => {
  const article = draft();
  const other = {
    site,
    slug: 'outra-materia',
    status: 'published',
    editorial: draft(),
  };
  other.editorial.media.cover.url = url.replaceAll(
    'a'.repeat(64),
    'b'.repeat(64),
  );
  const archive = [
    { ...other, site: 'outro' },
    { ...other, status: 'draft' },
    { ...other, slug },
  ];
  assert.equal(inspect(article, archive).canPublish, true);
  archive.push(other);
  assert.deepEqual(errors(inspect(article, archive)), ['related_unavailable']);
  article.document.seo.related = [other.slug];
  assert.equal(inspect(article, archive).canPublish, true);
  archive.push({ ...other, slug: 'terceiro' });
  assert.deepEqual(errors(inspect(article, archive)), ['related_unavailable']);
  article.document.seo.related.push('terceiro');
  assert.equal(inspect(article, archive).canPublish, true);
  article.document.seo.related.push('inventado');
  assert.deepEqual(errors(inspect(article, archive)), ['related_unavailable']);
});

test('Contagem do blog, avisos, repetição em blocos e links artificiais', () => {
  const article = draft();
  const { words } = inspect(article).metrics;
  const block = article.document.sections[1].blocks[0];
  block.text = block.text
    .split(' ')
    .slice(0, 170 - (words - 300))
    .join(' ');
  assert.equal(inspect(article).metrics.words, 300);
  assert.equal(inspect(article).canPublish, true);
  block.text = block.text.split(' ').slice(1).join(' ');
  assert.deepEqual(errors(inspect(article)), ['words_short']);
  for (const text of [
    '. '.repeat(180),
    'É preciso garantir todas as condições de trabalho. '.repeat(22),
    'Lorem ipsum dolor sit amet',
  ]) {
    block.text = text;
    const report = inspect(article);
    assert.equal(report.canPublish, false);
    assert.ok(
      report.issues.some(
        (i) =>
          i.path.join('.') === 'document.sections.1.blocks.0.text' && i.fix,
      ),
    );
  }
  block.text = article.document.sections[0].paragraphs[0].toUpperCase();
  assert.ok(errors(inspect(article)).includes('repeated_text'));
  article.document.sections[1].blocks.push({
    type: 'cta',
    label: 'Saiba mais',
    url: 'https://loja.example.org/pedido',
  });
  assert.ok(errors(inspect(article)).includes('placeholder_url'));
});

test('Inspecione todas as variantes, alt, formato e proporção de exibição com EXIF', async () => {
  const article = draft();
  article.media.thumbnail = {
    ...article.media.cover,
    width: 50,
    height: 40,
    alt: 'capa',
  };
  article.media.cover.url = url.replace('.webp', '.jpg');
  const report = inspect(article);
  assert.deepEqual(errors(report).sort(), [
    'cover_format',
    'image_alt',
    'image_too_small',
  ]);
  assert.ok(
    report.issues.some((i) => i.path.join('.') === 'media.thumbnail.alt'),
  );
  const bytes = await sharp({ create: picture })
    .withMetadata({ orientation: 6 })
    .webp()
    .toBuffer();
  const { width, height } = await dimensions(bytes);
  assert.deepEqual([width, height], [800, 1200]);
  const portrait = draft();
  Object.assign(portrait.media.cover, { width, height });
  assert.ok(errors(inspect(portrait)).includes('cover_ratio'));
});

test('Publicações concorrentes conferem mídias, destaques e vínculos no momento da escrita', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-quality-'));
  const original = process.env.DATA_DIR;
  process.env.DATA_DIR = directory;
  try {
    const repository = new PostsRepository();
    await repository.onModuleInit();
    const storage = new MediaStorage();
    const verify = new VerifyImagesUseCase(storage);
    const upload = new UploadMediaUseCase(storage);
    const save = new SaveEditorialUseCase(repository, verify);
    const publish = new PublishPostUseCase(repository, verify);
    const bytes = await sharp({ create: picture }).webp().toBuffer();
    const image = await upload.execute({ base64: bytes.toString('base64') });
    const keys = [key, { ...key, slug: 'segundo-guia' }];
    const drafts = await Promise.all(
      keys.map((key) => {
        const data = draft();
        data.document.slug = key.slug;
        data.document.featured = true;
        Object.assign(data.media.cover, image);
        return save.execute({ key, data, expectedVersion: 'new' });
      }),
    );
    assert.ok(drafts.every((d) => d.canPublish));
    const file = join(directory, image.url.slice(1));
    await writeFile(file, 'corrompida');
    await assert.rejects(
      publish.execute({ key, publish: true }),
      (e) =>
        e.status === 400 &&
        e.response.issues[0].path.join('.') === 'media.cover',
    );
    await writeFile(file, bytes);
    const attempts = await Promise.allSettled(
      keys.map((key, i) =>
        publish.execute({
          key,
          publish: true,
          expectedVersion: drafts[i].updatedAt,
        }),
      ),
    );
    assert.equal(attempts.filter((a) => a.status === 'fulfilled').length, 1);
    const rejected = attempts.find((a) => a.status === 'rejected').reason;
    assert.equal(rejected.status, 422);
    assert.deepEqual(errors(rejected.response.quality).sort(), [
      'cover_reused',
      'featured_conflict',
      'related_unavailable',
    ]);
    assert.equal(
      (await repository.all()).filter((p) => p.status === 'published').length,
      1,
    );
  } finally {
    if (original === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = original;
    await rm(directory, { recursive: true, force: true });
  }
});
