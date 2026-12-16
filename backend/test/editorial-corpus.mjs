import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, mkdtemp, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { PostsRepository } from '../dist/modules/posts/infrastructure/repositories/posts.repository.js';
import { SaveEditorialUseCase } from '../dist/modules/posts/application/use-cases/save-editorial.usecase.js';
import { SavePostUseCase } from '../dist/modules/posts/application/use-cases/save-post.usecase.js';
import { ListPostsUseCase } from '../dist/modules/posts/application/use-cases/list-posts.usecase.js';
import { PublishPostUseCase } from '../dist/modules/posts/application/use-cases/publish-post.usecase.js';
import { ReadPostUseCase } from '../dist/modules/posts/application/use-cases/read-post.usecase.js';
import { VerifyImagesUseCase } from '../dist/modules/media/application/verify-images.usecase.js';
import { UploadMediaUseCase } from '../dist/modules/media/application/upload-media.usecase.js';
import { MediaStorage } from '../dist/modules/media/infrastructure/media.storage.js';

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
    const save = new SaveEditorialUseCase(
      repository,
      new VerifyImagesUseCase(storage),
    );
    const upload = new UploadMediaUseCase(storage);
    const publish = new PublishPostUseCase(repository);
    const inventory = JSON.parse(
      await readFile(resolve('../docs/editorial/inventario.json'), 'utf8'),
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
        await save.execute({ key, data });
        expected.push({ key, data });
      }
    }
    for (const [sourceOrder, document] of radar.entries()) {
      const slug =
        'radar-' + createHash('sha256').update(document.url).digest('hex');
      const key = { site: 'pontok', slug },
        data = { format: 'pontok-radar-v1', document, sourceOrder };
      await save.execute({ key, data });
      expected.push({ key, data });
    }
    for (const { key } of expected.toReversed())
      await publish.execute({ key, publish: true });
    const reopened = new PostsRepository();
    await reopened.onModuleInit();
    const read = new ReadPostUseCase(reopened);
    for (const { key, data } of expected) {
      const stored = await read.execute({ key, publicOnly: true });
      assert.deepEqual(
        stored.editorial,
        data,
        `Todos campos, strings e arrays de ${key.slug}`,
      );
      assert.equal(stored.title, data.document.title);
      assert.equal(stored.excerpt, data.document.summary);
    }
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
