// Uso em frontend/: node test/editorial-archive.mjs <raiz do PontoK> <raiz do site BiddingHand>
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { withPanel } from './panel-session.mjs';
import { PostsRepository } from '../../backend/dist/modules/posts/infrastructure/repositories/posts.repository.js';
import { SaveEditorialUseCase } from '../../backend/dist/modules/posts/application/use-cases/save-editorial.usecase.js';
import { UploadMediaUseCase } from '../../backend/dist/modules/media/application/upload-media.usecase.js';
import { VerifyImagesUseCase } from '../../backend/dist/modules/media/application/verify-images.usecase.js';
import { MediaStorage } from '../../backend/dist/modules/media/infrastructure/media.storage.js';

// Como em produção, use a mesma origem. O preflight CORS por slug no Vite
// consome uma segunda requisição e pode esgotar o limite antes do logout.
process.env.FASTCONTEUDO_TEST_SAME_ORIGIN ??= '1';

const [pontok, biddinghand] = process.argv.slice(2);
assert.ok(
  pontok && biddinghand,
  'Informe a raiz do PontoK e a do site BiddingHand.',
);
const blog = join(pontok, 'frontend/src/blog');
const files = (await readdir(join(blog, 'posts'))).filter((name) =>
  name.endsWith('.json'),
);
const articles = await Promise.all(
  files.map(async (name) =>
    JSON.parse(await readFile(join(blog, 'posts', name), 'utf8')),
  ),
);
const radar = JSON.parse(await readFile(join(blog, 'imprensa.json'), 'utf8'));
const { blogPosts } = await import(
  pathToFileURL(resolve(biddinghand, 'blog-posts.mjs'))
);

// Preparação local, antes de subir a API. O navegador segue o contrato HTTP normal.
async function seed(directory, site, documents) {
  const previous = process.env.DATA_DIR;
  try {
    process.env.DATA_DIR = directory;
    const repository = new PostsRepository();
    await repository.onModuleInit();
    const storage = new MediaStorage();
    const save = new SaveEditorialUseCase(
      repository,
      new VerifyImagesUseCase(storage),
    );
    const upload = new UploadMediaUseCase(storage);
    for (const [index, document] of documents.entries()) {
      const key = { site, slug: document.slug ?? 'radar-' + index };
      const format = document.slug ? site + '-v1' : 'pontok-radar-v1';
      const data = { format, document, sourceOrder: index };
      if (document.slug) {
        const file =
          site === 'pontok'
            ? join(
                pontok,
                'frontend/public/blog/capas',
                document.cover + '.webp',
              )
            : join(biddinghand, 'assets/blog', document.slug + '.webp');
        const base64 = await readFile(file, 'base64');
        data.media = {
          cover: {
            ...(await upload.execute({ base64 })),
            alt: '',
            decorative: true,
          },
        };
      }
      await save.execute({ key, data });
    }
  } finally {
    if (previous === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = previous;
  }
}

function bodyTexts(post) {
  return [
    post.title,
    post.summary,
    post.intro,
    post.introduction,
    post.example,
    ...(post.checklist ?? []),
    post.solution,
    post.help?.goal,
    post.help?.obstacle,
    post.help?.solution,
    post.quote,
    post.speaker,
    post.outlet,
    post.reporting?.outlet,
    ...(post.sources?.map((source) => source.label) ?? []),
    ...(post.sections?.flatMap((s) => [
      s.title,
      ...(s.paragraphs ?? []),
      ...(s.items ?? []),
      ...(s.dialogue?.flat() ?? []),
      ...(s.table?.flat() ?? []),
      s.source?.label,
      s.example,
    ]) ?? []),
  ].filter(Boolean);
}

async function verifyPreview(page, post) {
  const preview = page.getByRole('article', { name: 'Prévia editorial' });
  await preview
    .getByRole('heading', { name: post.title, exact: true })
    .waitFor();
  const content = (await preview.innerText()).replace(/\s+/g, ' ');
  const texts = bodyTexts(post);
  for (const text of texts) {
    assert.ok(
      content.includes(text.replace(/\s+/g, ' ')),
      `Trecho ausente em ${post.title} · ${text.slice(0, 48)}`,
    );
  }
  if (post.slug) {
    await preview
      .locator('img')
      .first()
      .evaluate((image) => image.decode());
    assert.ok(
      await preview
        .locator('img')
        .first()
        .evaluate(
          (image) => image.naturalWidth === Number(image.getAttribute('width')),
        ),
    );
  }
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    post.title,
  );
  return texts.length;
}

for (const [site, documents] of [
  ['pontok', [...articles, ...radar]],
  ['biddinghand', blogPosts],
]) {
  test('Acervo de ' + site + ' em Chrome a 320 px', async () => {
    await withPanel(
      async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        page.setDefaultTimeout(8000);
        let validations = 0;
        page.on('request', request => {
          if (request.url().endsWith('/validate')) validations++;
        });
        if (site === 'biddinghand')
          await page.getByRole('button', { name: 'BiddingHand' }).click();
        const pending = new Map(documents.map((post) => [post.title, post]));
        assert.equal(pending.size, documents.length);
        let texts = 0;
        while (pending.size) {
          const cards = page.locator('.post-card');
          await cards
            .first()
            .getByRole('button', { name: 'Ver prévia' })
            .waitFor();
          const titles = await cards.locator('h3').allTextContents();
          for (const [index, title] of titles.entries()) {
            const post = pending.get(title);
            assert.ok(post, 'Título inesperado ou repetido · ' + title);
            await cards
              .nth(index)
              .getByRole('button', { name: 'Ver prévia' })
              .click();
            texts += await verifyPreview(page, post);
            pending.delete(title);
          }
          if (pending.size) {
            await page.getByRole('button', { name: 'Próxima' }).click();
            await cards
              .getByRole('heading', { name: titles[0], exact: true })
              .waitFor({ state: 'detached' });
          }
        }
        assert.equal(validations, 0, 'Abrir prévias não deve revalidar o acervo');
        const sections = documents.reduce(
          (n, post) => n + (post.sections?.length ?? 0),
          0,
        );
        const images = documents.filter((post) => post.slug).length;
        console.log(
          `${site} · ${documents.length} prévias, ${texts} trechos, ${sections} intertítulos e ${images} imagens.`,
        );
      },
      (directory) => seed(directory, site, documents),
    );
  });
}
