import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const [pontokPath, biddinghandPath, sharpPath] = process.argv.slice(2);
if (!pontokPath || !biddinghandPath)
  throw new Error(
    'Informe as raízes Pontok/pontok e BIDDINGHAND/site; opcional: caminho do sharp para pranchas.',
  );
const root = resolve(import.meta.dirname, '..');
const { imageSize } = createRequire(join(root, 'backend/package.json'))(
  'image-size',
);
const output = join(root, 'docs', 'editorial');
await mkdir(output, { recursive: true });
const sharp = sharpPath
  ? createRequire(import.meta.url)(resolve(sharpPath))
  : null;
const pkDirectory = join(pontokPath, 'frontend/src/blog');
const pkFiles = (await readdir(join(pkDirectory, 'posts')))
  .filter((file) => file.endsWith('.json'))
  .sort();
const pk = await Promise.all(
  pkFiles.map(async (file) =>
    JSON.parse(await readFile(join(pkDirectory, 'posts', file), 'utf8')),
  ),
);
const bh = (
  await import(pathToFileURL(join(resolve(biddinghandPath), 'blog-posts.mjs')))
).blogPosts;
const radar = JSON.parse(
  await readFile(join(pkDirectory, 'imprensa.json'), 'utf8'),
);
const result = {
  auditedAt: new Date().toISOString(),
  scope:
    'Análise estrutural dos arquivos fornecidos. Sem reapuração factual ou verificação de produção.',
  sites: {},
  radar: {
    count: radar.length,
    fields: [...new Set(radar.flatMap(Object.keys))],
    entries: radar.map((item) => ({
      title: item.title,
      summary: item.summary,
      outlet: item.outlet,
      date: item.date,
      hasQuote: !!item.quote,
      payloadSha256: createHash('sha256')
        .update(JSON.stringify(item))
        .digest('hex'),
    })),
  },
};
for (const [site, posts] of [
  ['pontok', pk],
  ['biddinghand', bh],
]) {
  const fields = {},
    counts = {
      strings: 0,
      characters: 0,
      subtitles: 0,
      paragraphs: 0,
      tables: 0,
      dialogues: 0,
      examples: 0,
      sourceLinks: 0,
    };
  function walk(value, path = '') {
    if (typeof value === 'string') {
      counts.strings++;
      counts.characters += value.length;
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      for (const item of value) walk(item, path + '[]');
      return;
    }
    for (const [key, item] of Object.entries(value)) {
      const current = path ? path + '.' + key : key;
      fields[current] = (fields[current] ?? 0) + 1;
      walk(item, current);
    }
  }
  const entries = [],
    images = [],
    hashes = new Map();
  for (let index = 0; index < posts.length; index++) {
    const post = posts[index];
    walk(post);
    counts.subtitles += post.sections.length;
    counts.paragraphs += post.sections.reduce(
      (sum, section) => sum + (section.paragraphs?.length ?? 0),
      0,
    );
    counts.tables += post.sections.filter((section) => section.table).length;
    counts.dialogues += post.sections.filter(
      (section) => section.dialogue,
    ).length;
    counts.examples +=
      Number(Boolean(post.example)) +
      post.sections.filter((section) => section.example).length;
    counts.sourceLinks +=
      post.sources?.length ??
      post.sections.filter((section) => section.source).length;
    const image =
      site === 'pontok'
        ? join(pontokPath, `frontend/public/blog/capas/${post.cover}.webp`)
        : join(biddinghandPath, `assets/blog/${post.slug}.webp`);
    const bytes = await readFile(image);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const metadata = imageSize(bytes);
    const filename = image.split(/[\\/]/).pop();
    const { width, height, type: format } = metadata;
    const cover = {
      filename,
      bytes: bytes.length,
      sha256,
      width,
      height,
      format,
    };
    const seen = hashes.get(sha256) ?? [];
    seen.push(post.slug);
    hashes.set(sha256, seen);
    const subtitles = post.sections.map((section) => section.title);
    entries.push({
      slug: post.slug,
      title: post.title,
      summary: post.summary,
      subtitles,
      fields: Object.keys(post),
      cover,
      titleLength: post.title.length,
      summaryLength: post.summary.length,
      payloadSha256: createHash('sha256')
        .update(JSON.stringify(post))
        .digest('hex'),
    });
    if (sharp) {
      const width = 210,
        height = site === 'pontok' ? 140 : 118;
      const thumb = await sharp(bytes)
        .resize(width, height, { fit: 'inside', withoutEnlargement: true })
        .png()
        .toBuffer();
      images.push({
        input: thumb,
        left: (index % 6) * 230 + 10,
        top: Math.floor(index / 6) * 180 + 10,
      });
      const label = Buffer.from(
        `<svg width="220" height="24"><text x="2" y="18" font-size="12" fill="#1f2937">${index + 1}. ${post.slug.slice(0, 28)}</text></svg>`,
      );
      images.push({
        input: label,
        left: (index % 6) * 230 + 8,
        top: Math.floor(index / 6) * 180 + 154,
      });
    }
  }
  result.sites[site] = {
    articles: posts.length,
    counts,
    fields,
    entries,
    duplicateImageBytes: [...hashes.values()].filter(
      (slugs) => slugs.length > 1,
    ),
    distinctDimensions: [
      ...new Set(
        entries.map((entry) => `${entry.cover.width}x${entry.cover.height}`),
      ),
    ],
  };
  if (sharp)
    await sharp({
      create: {
        width: 1380,
        height: Math.ceil(posts.length / 6) * 180,
        channels: 3,
        background: '#faf8f2',
      },
    })
      .composite(images)
      .png()
      .toFile(join(output, `${site}-capas.png`));
}
await writeFile(
  join(output, 'inventario.json'),
  JSON.stringify(result, null, 2) + '\n',
);
console.log(
  JSON.stringify(
    Object.fromEntries(
      Object.entries(result.sites).map(([site, data]) => [
        site,
        {
          articles: data.articles,
          counts: data.counts,
          dimensions: data.distinctDimensions,
          duplicateImageBytes: data.duplicateImageBytes,
        },
      ]),
    ),
  ),
);
console.log(
  `Radar: ${radar.length}. Inventário: docs/editorial/inventario.json`,
);
