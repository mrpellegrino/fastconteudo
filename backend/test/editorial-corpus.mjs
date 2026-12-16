import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, mkdtemp, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { PostsRepository } from '../dist/modules/posts/infrastructure/repositories/posts.repository.js';
import { assessQuality } from '../dist/modules/posts/application/editorial-quality.js';
import { SaveEditorialUseCase } from '../dist/modules/posts/application/use-cases/save-editorial.usecase.js';
import { SavePostUseCase } from '../dist/modules/posts/application/use-cases/save-post.usecase.js';
import { ListPostsUseCase } from '../dist/modules/posts/application/use-cases/list-posts.usecase.js';
import { PublishPostUseCase } from '../dist/modules/posts/application/use-cases/publish-post.usecase.js';
import { ReadPostUseCase } from '../dist/modules/posts/application/use-cases/read-post.usecase.js';
import { VerifyImagesUseCase } from '../dist/modules/media/application/verify-images.usecase.js';
import { UploadMediaUseCase } from '../dist/modules/media/application/upload-media.usecase.js';
import { MediaStorage } from '../dist/modules/media/infrastructure/media.storage.js';

function checkQuality({ slug }, { format, document }, quality, published) {
  const expectedErrors = [];
  if (!published && format === 'pontok-v1' && document.seo.related.length)
    expectedErrors.push('related_unavailable');
  if (format === 'biddinghand-v1' && !document.sections.some((s) => s.source))
    expectedErrors.push('source_required');
  assert.deepEqual(
    quality.issues.filter((i) => i.severity === 'error').map((i) => i.code),
    expectedErrors,
    slug,
  );
  assert.equal(quality.canPublish, expectedErrors.length === 0, slug);
  for (const issue of quality.issues) {
    assert.ok(
      issue.path.length && issue.message.trim() && issue.fix.trim(),
      slug,
    );
  }
  assert.equal(quality.metrics.titleChars, document.title.length, slug);
  assert.equal(quality.metrics.summaryChars, document.summary.length, slug);
  assert.equal(quality.metrics.sections, document.sections?.length ?? 0, slug);
  assert.ok(quality.metrics.words > 0, slug);
}

function missingSource(error) {
  return (
    error.status === 422 &&
    error.response.quality.issues.some(
      (issue) => issue.code === 'source_required',
    )
  );
}

test('Acervo completo dos blogs e do Radar, com capas e ordem original', async () => {
  const [pontok, biddinghand] = process.argv.slice(2);
  assert.ok(
    pontok && biddinghand,
    'Informe as raízes dos dois sites após o script.',
  );
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-corpus-'));
  const previous = process.env.DATA_DIR;
  process.env.DATA_DIR = directory;
  try {
    const repository = new PostsRepository();
    await repository.onModuleInit();
    const storage = new MediaStorage();
    const verify = new VerifyImagesUseCase(storage);
    const save = new SaveEditorialUseCase(repository, verify);
    const upload = new UploadMediaUseCase(storage);
    const publish = new PublishPostUseCase(repository, verify);
    const inventory = JSON.parse(
      await readFile(
        new URL('../../docs/editorial/inventario.json', import.meta.url),
        'utf8',
      ),
    );
    const pkDirectory = join(pontok, 'frontend/src/blog');
    const pk = await Promise.all(
      (await readdir(join(pkDirectory, 'posts')))
        .filter((file) => file.endsWith('.json'))
        .sort()
        .map(async (file) =>
          JSON.parse(await readFile(join(pkDirectory, 'posts', file), 'utf8')),
        ),
    );
    const bh = (
      await import(pathToFileURL(join(resolve(biddinghand), 'blog-posts.mjs')))
    ).blogPosts;
    const radar = JSON.parse(
      await readFile(join(pkDirectory, 'imprensa.json'), 'utf8'),
    );
    const expected = [];
    for (const [site, documents] of [
      ['pontok', pk],
      ['biddinghand', bh],
    ]) {
      for (const [sourceOrder, document] of documents.entries()) {
        const entry = inventory.sites[site].entries.find(
          (item) => item.slug === document.slug,
        );
        assert.ok(entry, `Documento inventariado: ${document.slug}`);
        assert.equal(
          createHash('sha256').update(JSON.stringify(document)).digest('hex'),
          entry.payloadSha256,
        );
        const file =
          site === 'pontok'
            ? join(pontok, `frontend/public/blog/capas/${document.cover}.webp`)
            : join(biddinghand, `assets/blog/${document.slug}.webp`);
        const bytes = await readFile(file);
        const { url, width, height } = await upload.execute({
          base64: bytes.toString('base64'),
        });
        assert.deepEqual(
          [width, height],
          [entry.cover.width, entry.cover.height],
        );
        const persisted = await readFile(join(directory, url.slice(1)));
        assert.deepEqual(
          persisted,
          bytes,
          `Bytes originais da capa ${document.slug}`,
        );
        assert.equal(
          createHash('sha256').update(persisted).digest('hex'),
          entry.cover.sha256,
        );
        const media = {
          cover: {
            url,
            width: entry.cover.width,
            height: entry.cover.height,
            alt: '',
            decorative: true,
            sourceName: entry.cover.filename,
          },
        };
        const data = { format: site + '-v1', document, media, sourceOrder };
        const key = { site, slug: document.slug };
        expected.push({ key, data });
      }
    }
    for (const [sourceOrder, document] of radar.entries()) {
      const slug =
        'radar-' + createHash('sha256').update(document.url).digest('hex');
      const key = { site: 'pontok', slug },
        data = { format: 'pontok-radar-v1', document, sourceOrder };
      assert.equal(
        createHash('sha256').update(JSON.stringify(document)).digest('hex'),
        inventory.radar.entries[sourceOrder].payloadSha256,
      );
      expected.push({ key, data });
    }
    let readyDrafts = 0;
    for (const { key, data } of expected) {
      const draft = await save.execute({ key, data });
      assert.equal(draft.status, 'draft');
      assert.equal(draft.canPublish, draft.quality.canPublish);
      checkQuality(key, data, draft.quality, false);
      if (draft.canPublish) readyDrafts++;
      if (data.format === 'biddinghand-v1')
        assert.equal(
          draft.readingMinutes,
          Math.ceil(draft.quality.metrics.words / 200),
        );
      if (data.format === 'biddinghand-v1' && !draft.canPublish) {
        await assert.rejects(
          publish.execute({ key, publish: true }),
          missingSource,
        );
        assert.equal(
          (await repository.find(key.site, key.slug)).status,
          'draft',
        );
      }
    }
    // Simula os registros já publicados antes da adoção das regras editoriais.
    // Só com o acervo completo os links entre artigos têm seus destinos publicados.
    for (const { key } of expected.toReversed()) {
      await repository.mutate(key.site, key.slug, (post) => ({
        ...post,
        status: 'published',
        publishedAt: post.updatedAt,
      }));
    }
    const reopened = new PostsRepository();
    await reopened.onModuleInit();
    const read = new ReadPostUseCase(reopened);
    const revise = new SaveEditorialUseCase(reopened, verify);
    const archive = await reopened.all();
    assert.equal(archive.length, expected.length);
    let ready = 0;
    let withWarnings = 0;
    for (const { key, data } of expected) {
      const stored = await read.execute({ key, publicOnly: true });
      const report = assessQuality(key, stored.editorial, archive);
      checkQuality(key, data, report, true);
      if (report.canPublish) ready++;
      else {
        await assert.rejects(
          revise.execute({
            key,
            data,
            publishRevision: true,
            expectedVersion: stored.updatedAt,
          }),
          missingSource,
        );
        assert.deepEqual(await read.execute({ key, publicOnly: true }), stored);
      }
      if (report.issues.some((i) => i.severity === 'warning')) withWarnings++;
      assert.deepEqual(
        stored.editorial,
        data,
        `Todos campos, strings e arrays de ${key.slug}`,
      );
      assert.equal(stored.title, data.document.title);
      assert.equal(stored.excerpt, data.document.summary);
      assert.ok(!('quality' in stored));
    }
    console.log(
      `Antes de ativar os links entre artigos, ${readyDrafts} de ${expected.length} rascunhos aptos. No acervo reaberto, ${ready} aptos, ${archive.length - ready} sem fonte e ${withWarnings} com avisos.`,
    );
    assert.equal(expected.length, pk.length + bh.length + radar.length);
    const list = new ListPostsUseCase(reopened);
    for (const [site, format, originals] of [
      [
        'pontok',
        'pontok-v1',
        pk.toSorted(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            (a.position ?? Infinity) - (b.position ?? Infinity),
        ),
      ],
      ['biddinghand', 'biddinghand-v1', bh],
      [
        'pontok',
        'pontok-radar-v1',
        radar.toSorted((a, b) => b.date.localeCompare(a.date)),
      ],
    ]) {
      const summaries = [];
      for (let page = 1; summaries.length < originals.length; page++) {
        const { data, meta } = await list.execute({
          query: { site, format, page, pageSize: 10 },
          publicOnly: true,
        });
        assert.equal(meta.total, originals.length);
        assert.ok(data.length);
        summaries.push(...data);
      }
      assert.deepEqual(
        summaries.map((s) => s.title),
        originals.map((d) => d.title),
      );
      assert.ok(
        summaries.every((s) => !('content' in s) && !('editorial' in s)),
      );
      if (format === 'pontok-v1')
        assert.equal(summaries.filter((s) => s.featured).length, 1);
    }
    const sample = expected[0];
    await assert.rejects(
      save.execute({ key: sample.key, data: expected.at(-1).data }),
      (error) => error.status === 409,
    );
    const badSize = structuredClone(sample.data);
    badSize.media.cover.width++;
    await assert.rejects(
      save.execute({ key: sample.key, data: badSize }),
      (error) => error.status === 400,
    );
    const badSource = structuredClone(sample.data);
    badSource.document.sources[0].url = 'https://';
    await assert.rejects(
      save.execute({ key: sample.key, data: badSource }),
      (error) => error.status === 400,
    );
    await assert.rejects(
      new SavePostUseCase(repository).execute({
        key: sample.key,
        data: {
          title: 'Truncado',
          excerpt: '',
          content: 'Sem metadados',
          tags: [],
        },
      }),
      (error) => error.status === 409,
    );
    await assert.rejects(
      save.execute({
        key: sample.key,
        data: {
          ...sample.data,
          document: { ...sample.data.document, unknownField: 'Não descartar' },
        },
      }),
      (error) => error.status === 400,
    );
    assert.deepEqual(
      (await repository.find(sample.key.site, sample.key.slug)).editorial,
      sample.data,
    );
    console.log(
      `Fidelidade: ${pk.length + bh.length} artigos, ${radar.length} Radar, ${pk.length + bh.length} imagens; documentos e bytes iguais após persistência/releitura.`,
    );
  } finally {
    if (previous === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  }
});
