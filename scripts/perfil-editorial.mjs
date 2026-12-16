// Lê as fontes locais dos dois blogs. Não imprime os corpos dos artigos.
import { readFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const [pontok, biddinghand, option] = process.argv.slice(2);
if (!pontok || !biddinghand) throw new Error('Informe as raízes Pontok/pontok e BIDDINGHAND/site.');
const { imageSize } = createRequire(new URL('../backend/package.json', import.meta.url))('image-size');
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const folder = join(pontok, 'frontend/src/blog');
const files = (await readdir(join(folder, 'posts'))).filter(file => file.endsWith('.json')).sort();
const pk = await Promise.all(files.map(file => json(join(folder, 'posts', file))));
const radar = await json(join(folder, 'imprensa.json'));
const { blogPosts: bh } = await import(pathToFileURL(resolve(biddinghand, 'blog-posts.mjs')));

const normalize = value => value.normalize('NFD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
const duplicates = values => values.length - new Set(values.map(normalize)).size;
const sum = values => values.reduce((total, value) => total + value, 0);
const distribution = values => Object.fromEntries(Object.entries(Object.groupBy(values, v => v)).map(([key, group]) => [key, group.length]));
function stats(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = (values.length - 1) / 2;
  return { min: sorted.at(0), median: (sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2, max: sorted.at(-1) };
}

// Mesmos componentes e divisão por espaços de Meta (PontoK) e postDetails (BiddingHand).
function words(post) {
  const chunks = post.help
    ? [post.introduction, post.help.obstacle, post.help.solution, ...post.sections.flatMap(section => [
      section.title, ...(section.paragraphs ?? []), ...(section.items ?? []), section.example,
      ...(section.dialogue ?? []).flat(), ...(section.table ?? []).flat(),
    ])]
    : [post.intro, ...post.sections.flatMap(section => section.paragraphs), post.example, ...post.checklist, post.solution];
  return chunks.join(' ').trim().split(/\s+/).length;
}

async function measure(posts, coverDir) {
  const sections = posts.flatMap(p => p.sections);
  const paragraphs = sections.flatMap(s => s.paragraphs ?? []);
  const entries = await Promise.all(posts.map(async post => {
    const file = (post.cover ?? post.slug) + '.webp';
    const bytes = await readFile(join(coverDir, file));
    const { width, height } = imageSize(bytes);
    const size = width + '×' + height;
    const sources = post.sources ?? post.sections.flatMap(s => s.source ?? []);
    return {
      slug: post.slug, title: post.title.length, summary: post.summary.length, words: words(post),
      sections: post.sections.length, sources: sources.length, file, size, bytes: bytes.length,
      imageHash: createHash('sha256').update(bytes).digest('hex'),
    };
  }));
  const hashes = entries.map(item => item.imageHash);
  return {
    articles: entries.length,
    lengths: Object.fromEntries(['title', 'summary', 'words', 'bytes'].map(key => [key, stats(entries.map(item => item[key]))])),
    titlesEndingInQuestion: posts.filter(p => p.title.endsWith('?')).length,
    titlesStartingWithComo: posts.filter(p => /^como\b/i.test(p.title)).length,
    titleDuplicates: duplicates(posts.map(p => p.title)), summaryDuplicates: duplicates(posts.map(p => p.summary)),
    introDuplicates: duplicates(posts.map(p => p.intro ?? p.introduction)),
    solutionDuplicates: duplicates(posts.map(p => p.solution ?? p.help.solution)),
    subtitles: sections.length, subtitleDuplicates: duplicates(sections.map(s => s.title)),
    subtitlesEndingInQuestion: sections.filter(s => s.title.endsWith('?')).length,
    paragraphs: paragraphs.length, paragraphDuplicates: duplicates(paragraphs),
    sectionsPerArticle: distribution(entries.map(item => item.sections)),
    readingMinutes: distribution(entries.map(item => Math.ceil(item.words / 200))),
    sourceLinks: sum(entries.map(item => item.sources)),
    withoutSectionOrArticleSource: entries.filter(item => !item.sources).map(item => item.slug),
    imageSizes: distribution(entries.map(item => item.size)), repeatedFiles: hashes.length - new Set(hashes).size,
    ...(option === '--artigos' && { entries }),
  };
}

const pkSlugs = new Set(pk.map(p => p.slug));
const sections = bh.flatMap(p => p.sections);
const report = {
  pontok: {
    ...await measure(pk, join(pontok, 'frontend/public/blog/capas')),
    kind: distribution(pk.map(p => p.kind)), scope: distribution(pk.map(p => p.scope)),
    separatePublication: pk.filter(p => p.published).length, featured: pk.filter(p => p.featured).map(p => p.slug),
    citiesInFederalArticles: pk.filter(p => p.scope === 'Federal' && p.place !== 'Brasil').map(p => p.place),
    coverSameAsSlug: pk.filter(p => p.cover === p.slug).length,
    reporting: pk.filter(p => p.reporting).length, checklistItems: sum(pk.map(p => p.checklist.length)),
    related: sum(pk.map(p => p.seo.related.length)), brokenRelated: pk.flatMap(p => p.seo.related.filter(slug => !pkSlugs.has(slug))),
    duplicateQueries: duplicates(pk.map(p => p.seo.query)), examples: pk.filter(p => p.example).length,
    querySameAsTitle: pk.filter(p => normalize(p.title) === normalize(p.seo.query)).length,
  },
  radar: {
    entries: radar.length, outlets: new Set(radar.map(p => p.outlet)).size, quotes: radar.filter(p => p.quote && p.speaker).length,
    quotesWithoutSpeaker: radar.filter(p => p.quote && !p.speaker).length, summaries: stats(radar.map(p => p.summary.length)),
  },
  biddinghand: {
    ...await measure(bh, join(biddinghand, 'assets/blog')),
    topics: distribution(bh.map(p => p.topic)), publicationDates: distribution(bh.map(p => p.publishedAt)),
    memory: bh.filter(p => p.help.memory).length, duplicateGoals: duplicates(bh.map(p => p.help.goal)),
    withPracticalBlock: bh.filter(p => p.sections.some(s => s.table || s.dialogue || s.items || s.example)).length,
    tables: sections.filter(s => s.table).length, dialogueBlocks: sections.filter(s => s.dialogue).length,
    speeches: sum(sections.map(s => s.dialogue?.length ?? 0)), messages: sections.filter(s => s.example).length,
    lists: sections.filter(s => s.items).length, listItems: sum(sections.map(s => s.items?.length ?? 0)),
    outsideWordTarget: bh.filter(p => words(p) < 750 || words(p) > 950).length,
  },
};
console.log(JSON.stringify(report, null, 2));
