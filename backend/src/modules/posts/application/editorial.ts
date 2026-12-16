import type { Editorial } from '../presentation/dtos/editorial.dto';
import type { Post, PostSummary } from '../presentation/dtos/post.dto';

type Guide = Extract<Editorial, { format: 'biddinghand-v1' }>['document'];

// Mesma base de palavras usada por postDetails no blog da BiddingHand.
function readingMinutes(post: Guide): number {
  const words = [
    post.introduction,
    post.help.obstacle,
    post.help.solution,
    ...post.sections.flatMap((s) => [
      s.title,
      ...(s.paragraphs ?? []),
      ...(s.items ?? []),
      s.example,
      ...(s.dialogue ?? []).flat(),
      ...(s.table ?? []).flat(),
    ]),
  ];
  return Math.ceil(words.join(' ').trim().split(/\s+/).length / 200);
}

export function toSummary(post: Post): PostSummary {
  const { content: _content, editorial, ...base } = post;
  if (!editorial) return { ...base, format: 'markdown' };
  const { format, media, sourceOrder } = editorial;
  const summary = { ...base, format, media, sourceOrder };
  if (editorial.format === 'biddinghand-v1') {
    const { category, topic, publishedAt } = editorial.document;
    return {
      ...summary,
      category,
      topic,
      editorialDate: publishedAt,
      readingMinutes: readingMinutes(editorial.document),
    };
  }
  if (editorial.format === 'pontok-radar-v1')
    return { ...summary, editorialDate: editorial.document.date };
  const {
    category,
    scope,
    kind,
    place,
    featured,
    position,
    date,
    reviewed,
    published,
    seo,
  } = editorial.document;
  return {
    ...summary,
    category,
    scope,
    kind,
    place,
    featured,
    position,
    editorialDate: date,
    reviewed,
    published,
    seo,
  };
}

export function feedOrder(a: PostSummary, b: PostSummary): number {
  const dateA = a.editorialDate ?? a.publishedAt ?? a.createdAt;
  const dateB = b.editorialDate ?? b.publishedAt ?? b.createdAt;
  const rank = (post: PostSummary) => post.position ?? Number.MAX_SAFE_INTEGER;
  return (
    dateB.localeCompare(dateA) ||
    rank(a) - rank(b) ||
    (a.sourceOrder ?? Number.MAX_SAFE_INTEGER) -
      (b.sourceOrder ?? Number.MAX_SAFE_INTEGER) ||
    a.slug.localeCompare(b.slug)
  );
}

// A fonte de verdade é editorial.document. Este texto atende leitores de Markdown.
export function articleText(editorial: Editorial): string {
  if (editorial.format === 'pontok-radar-v1') {
    const p = editorial.document;
    return [
      p.summary,
      p.quote && `> “${p.quote}” — ${p.speaker}`,
      `[${p.outlet} · ${p.author}](${p.url})`,
      '## Na prática com o PontoK',
      p.solution,
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  if (editorial.format === 'pontok-v1') {
    const p = editorial.document;
    const guide = p.scope === 'Produto';
    return [
      p.intro,
      ...p.sections.flatMap((s) => ['## ' + s.title, ...s.paragraphs]),
      '## Um exemplo na prática',
      p.example,
      '## O que conferir no RH',
      p.checklist.map((item) => '- ' + item).join('\n'),
      guide ? '## Comece pelo PontoK' : '## Como o PontoK ajuda',
      p.solution,
      guide ? '## Acesso e suporte' : '## Fontes oficiais',
      ...p.sources.map((s) => `[${s.label}](${s.url})`),
      ...(p.reporting
        ? [
            `Reportagem que motivou esta análise · [${p.reporting.outlet}](${p.reporting.url})`,
          ]
        : []),
    ].join('\n\n');
  }
  const p = editorial.document;
  return [
    p.introduction,
    ...p.sections.flatMap(sectionText),
    '## Por que isso é difícil na rotina?',
    p.help.obstacle,
    '## Como a BiddingHand pode ajudar',
    p.help.solution,
  ].join('\n\n');
}

function sectionText(s: Guide['sections'][number]): string[] {
  const parts = ['## ' + s.title, ...(s.paragraphs ?? [])];
  if (s.source) parts.push(`[${s.source.label}](${s.source.url})`);
  if (s.items) parts.push(s.items.map((item) => '- ' + item).join('\n'));
  if (s.table) {
    const [head, ...rows] = s.table;
    parts.push(
      [head, head.map(() => '---'), ...rows]
        .map(
          (row) =>
            '| ' +
            row.map((cell) => cell.replaceAll('|', '\\|')).join(' | ') +
            ' |',
        )
        .join('\n'),
    );
  }
  if (s.dialogue)
    parts.push(
      '**Exemplo de conversa**',
      ...s.dialogue.map(([who, speech]) => `**${who}** ${speech}`),
    );
  if (s.example) parts.push('**Exemplo de mensagem**', '> ' + s.example);
  return parts;
}
