import { Allow } from 'class-validator';
import { z } from 'zod';

const text = z.string().regex(/\S/, 'Preencha o texto.');
const slug = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const date = z.iso.date();
const url = text.refine((value) => {
  if (!/^https:\/\/[^\s\\]+$/i.test(value) || !URL.canParse(value))
    return false;
  const parsed = new URL(value);
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
}, 'Informe um link HTTPS sem credenciais.');
const source = z.object({ label: text, url }).strict();
const credit = z.object({ name: text, role: text, url }).strict();
const feature = z.enum([
  'ponto',
  'escalas',
  'banco-de-horas',
  'relatorios',
  'agente-k',
]);
const image = z
  .object({
    url: text.regex(/^\/media\/[a-f0-9]{64}\.(png|jpg|webp)$/),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: z.string(),
    decorative: z.boolean(),
    caption: text.optional(),
    credit: text.optional(),
    sourceName: text.regex(/^[^\\/\p{Cc}]+$/u).optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.decorative ? value.alt === '' : value.alt.trim().length > 0,
    'Imagem decorativa usa alt vazio; imagem informativa exige descrição.',
  );

const block = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('paragraph'), text }),
  z.strictObject({ type: z.literal('heading'), text }),
  z.strictObject({
    type: z.literal('callout'),
    tone: z.enum(['info', 'tip', 'warning']),
    title: text,
    text,
  }),
  z
    .strictObject({
      type: z.literal('table'),
      caption: text.optional(),
      headers: z.array(text).min(1).max(16),
      rows: z.array(z.array(text).min(1).max(16)).min(1).max(100),
    })
    .superRefine((table, ctx) => {
      table.rows.forEach((row, index) => {
        if (row.length !== table.headers.length)
          ctx.addIssue({
            code: 'custom',
            path: ['rows', index],
            message:
              'Use uma célula por coluna do cabeçalho (' +
              table.headers.length +
              ').',
          });
      });
    }),
  z.strictObject({
    type: z.literal('list'),
    items: z.array(text).min(1),
    ordered: z.boolean().optional(),
  }),
  z.strictObject({
    type: z.literal('quote'),
    text,
    author: text,
    source: source.optional(),
  }),
  z.strictObject({
    type: z.literal('dialogue'),
    lines: z.array(z.tuple([text, text])).min(1),
  }),
  z.strictObject({
    type: z.literal('faq'),
    items: z
      .array(z.strictObject({ question: text, answer: text }))
      .min(1)
      .max(20),
  }),
  z.strictObject({ type: z.literal('cta'), label: text, url }),
  z.strictObject({ type: z.literal('image'), image }),
]);
export type EditorialBlock = z.infer<typeof block>;
const blocks = z.array(block).min(1).max(60).optional();
const pontok = z
  .object({
    slug,
    title: text.max(200),
    summary: text.max(500),
    category: text,
    scope: z.enum(['Federal', 'Estadual', 'Municipal', 'Produto']),
    place: text,
    kind: z.enum(['Notícia', 'Guia']),
    date,
    published: date.optional(),
    reviewed: date,
    cover: slug,
    featured: z.boolean().optional(),
    position: z.number().finite().optional(),
    intro: text,
    sections: z
      .array(
        z
          .object({ title: text, paragraphs: z.array(text).min(1), blocks })
          .strict(),
      )
      .min(1),
    example: text,
    checklist: z.array(text).min(1),
    solution: text,
    sources: z.array(source).min(1),
    seo: z
      .object({
        query: text,
        intent: z.enum(['entender', 'calcular', 'comparar', 'aplicar']),
        feature,
        related: z.array(slug).min(2).max(3),
      })
      .strict(),
    author: credit.optional(),
    legalReviewer: credit.optional(),
    reporting: z.object({ outlet: text, url }).strict().optional(),
  })
  .strict()
  .refine(
    (p) =>
      p.date <= (p.published ?? p.date) &&
      (p.published ?? p.date) <= p.reviewed,
    'Confira a ordem das datas de referência, publicação e revisão.',
  )
  .refine(
    (p) =>
      !p.seo.related.includes(p.slug) &&
      new Set(p.seo.related).size === p.seo.related.length,
    'Indique leituras distintas, fora da própria matéria.',
  );
const biddinghand = z
  .object({
    slug,
    title: text.max(200),
    summary: text.max(500),
    category: text,
    publishedAt: date,
    topic: z.enum(['vendas', 'atendimento', 'ia-na-operacao']),
    introduction: text,
    help: z
      .object({
        obstacle: text,
        solution: text,
        goal: text,
        memory: z.boolean().optional(),
      })
      .strict(),
    sections: z
      .array(
        z
          .object({
            title: text,
            paragraphs: z.array(text).min(1).optional(),
            blocks,
            source: source.optional(),
            dialogue: z
              .array(z.tuple([text, text]))
              .min(1)
              .optional(),
            example: text.optional(),
            items: z.array(text).min(1).optional(),
            table: z
              .array(z.array(text).min(1))
              .min(2)
              .refine(
                (rows) => rows.every((row) => row.length === rows[0].length),
                'Tabela deve manter todas as colunas.',
              )
              .optional(),
          })
          .strict()
          .refine(
            (s) =>
              Boolean(
                s.paragraphs ||
                s.dialogue ||
                s.example ||
                s.items ||
                s.table ||
                s.blocks,
              ),
            'Inclua conteúdo na seção.',
          ),
      )
      .min(1),
  })
  .strict();
const media = z
  .object({
    cover: image,
    thumbnail: image.optional(),
    social: image.optional(),
    original: image.optional(),
  })
  .strict();
const sourceOrder = z.number().int().nonnegative().optional();
export const editorialSchema = z.discriminatedUnion('format', [
  z
    .object({
      format: z.literal('pontok-v1'),
      document: pontok,
      media,
      sourceOrder,
    })
    .strict(),
  z
    .object({
      format: z.literal('biddinghand-v1'),
      sourceOrder,
      document: biddinghand,
      media,
    })
    .strict(),
  z
    .object({
      format: z.literal('pontok-radar-v1'),
      sourceOrder,
      document: z
        .object({
          outlet: text,
          author: text,
          date,
          url,
          title: text.max(200),
          summary: text.max(500),
          solution: text,
          feature,
          quote: text.optional(),
          speaker: text.optional(),
        })
        .strict()
        .refine(
          (value) => Boolean(value.quote) === Boolean(value.speaker),
          'Citação e pessoa citada devem aparecer juntas.',
        ),
      media: media.optional(),
    })
    .strict(),
]);
export type Editorial = z.infer<typeof editorialSchema>;
export class SaveEditorialDto {
  @Allow() sourceOrder?: number;
  @Allow() format!: unknown;
  @Allow() document!: unknown;
  @Allow() media!: unknown;
}
