import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { lstat, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { isAbsolute, join } from 'node:path';
const base = process.env.FASTCONTEUDO_URL;
const token = process.env.FASTCONTEUDO_TOKEN;
if (!base || !token)
  throw new Error(
    'Configure FASTCONTEUDO_URL e FASTCONTEUDO_TOKEN no ambiente do MCP.',
  );
if (!URL.canParse(base)) throw new Error('Confira FASTCONTEUDO_URL.');
const target = new URL(base);
if (
  target.protocol !== 'https:' &&
  !(
    target.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)
  )
)
  throw new Error('Use HTTPS fora do ambiente local.');
if (
  target.username ||
  target.password ||
  target.search ||
  target.hash ||
  !['/', '/fastconteudo', '/fastconteudo/'].includes(target.pathname)
)
  throw new Error('Informe a origem do serviço ou seu caminho /fastconteudo/.');
if (!target.pathname.endsWith('/')) target.pathname += '/';
const server = new McpServer({ name: 'fastconteudo', version: '0.1.0' });
const siteId = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const fixedSite = process.env.FASTCONTEUDO_SITE;
if (fixedSite && !siteId.safeParse(fixedSite).success)
  throw new Error('Identificador inválido em FASTCONTEUDO_SITE.');
const site = fixedSite ? z.literal(fixedSite).default(fixedSite) : siteId;
const format = z.enum(['pontok-v1', 'biddinghand-v1', 'pontok-radar-v1']);
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(160);
async function call(path, method = 'GET', body) {
  try {
    const response = await fetch(new URL(path.slice(1), target), {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const failure = [400, 409].includes(response.status)
        ? await response.json().catch(() => ({}))
        : {};
      const fields = failure?.issues
        ?.slice(0, 8)
        .map((issue) => issue.path.join('.'))
        .filter(Boolean);
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: [
              `HTTP ${response.status}`,
              failure?.message,
              fields?.join(', '),
            ]
              .filter(Boolean)
              .join(' · '),
          },
        ],
      };
    }
    return {
      content: [{ type: 'text', text: JSON.stringify(await response.json()) }],
    };
  } catch {
    return {
      isError: true,
      content: [
        { type: 'text', text: 'Não foi possível conectar ao Fastconteudo.' },
      ],
    };
  }
}
const key = { site, slug };
server.registerTool(
  'list_posts',
  {
    description:
      'Lista posts e rascunhos do site. Filtre pelo formato para distinguir matérias e Radar.',
    inputSchema: {
      site,
      format: format.or(z.literal('markdown')).optional(),
      page: z.number().int().min(1).default(1),
    },
    annotations: { readOnlyHint: true },
  },
  ({ site, page, format }) =>
    call(
      `/admin/posts?site=${site}&page=${page}${format ? '&format=' + format : ''}`,
    ),
);
server.registerTool(
  'get_post',
  {
    description: 'Lê um post, incluindo rascunhos.',
    inputSchema: key,
    annotations: { readOnlyHint: true },
  },
  ({ site, slug }) => call(`/admin/posts/${site}/${slug}`),
);
server.registerTool(
  'save_post',
  {
    description:
      'Cria ou substitui um post por site e slug. Sempre salva como rascunho; uma edição retira o post publicado do ar. Use publish_post após revisar.',
    inputSchema: {
      ...key,
      title: z.string().min(1).max(200),
      excerpt: z.string().max(500),
      content: z.string().min(1).max(200000),
      tags: z.array(z.string().max(50)).max(20).default([]),
      coverImage: z.string().optional(),
    },
    annotations: { destructiveHint: true, idempotentHint: true },
  },
  ({ site, slug, ...body }) =>
    call(`/admin/posts/${site}/${slug}`, 'PUT', body),
);
server.registerTool(
  'publish_post',
  {
    description:
      'Publica um post revisado para os leitores da API do site. Executar somente quando a tarefa autorizar a publicação.',
    inputSchema: key,
    annotations: { destructiveHint: true, idempotentHint: true },
  },
  ({ site, slug }) => call(`/admin/posts/${site}/${slug}/publish`, 'POST'),
);
server.registerTool(
  'unpublish_post',
  {
    description: 'Retira um post da API do site, preservando seu texto.',
    inputSchema: key,
    annotations: { destructiveHint: true, idempotentHint: true },
  },
  ({ site, slug }) => call(`/admin/posts/${site}/${slug}/unpublish`, 'POST'),
);
const uploadDir =
  process.env.FASTCONTEUDO_IMAGE_DIR ||
  fileURLToPath(new URL('../uploads/', import.meta.url));
server.registerTool(
  'upload_image',
  {
    description:
      'Envia PNG, JPEG ou WebP de até 5 MB. Passe filename do diretório local mcp/uploads (ou FASTCONTEUDO_IMAGE_DIR), ou base64. Com secret individual, informe site ou configure FASTCONTEUDO_SITE. Retorna url, width, height. A imagem é pública mesmo em rascunho.',
    inputSchema: {
      site: fixedSite ? site : siteId.optional(),
      filename: z
        .string()
        .max(200)
        .regex(/^[a-z0-9][a-z0-9_.-]*\.(png|jpe?g|webp)$/i)
        .optional(),
      base64: z.string().min(1).max(7000000).optional(),
    },
  },
  async ({ site, filename, base64 }) => {
    const fail = (text) => ({
      isError: true,
      content: [{ type: 'text', text }],
    });
    if (Boolean(filename) === Boolean(base64))
      return fail('Envie somente filename ou base64.');
    if (filename) {
      if (!isAbsolute(uploadDir))
        return fail('Use caminho absoluto para FASTCONTEUDO_IMAGE_DIR.');
      try {
        const source = join(uploadDir, filename);
        const info = await lstat(source);
        if (!info.isFile() || info.nlink !== 1 || info.size > 5 * 1024 * 1024)
          return fail(
            'Envie um arquivo regular de até 5 MB na pasta de imagens.',
          );
        base64 = await readFile(source, 'base64');
      } catch {
        return fail(
          'Imagem indisponível. Confira o nome e o diretório de envio.',
        );
      }
    }
    return call(site ? `/admin/media?site=${site}` : '/admin/media', 'POST', {
      base64,
    });
  },
);
server.registerTool(
  'save_editorial_post',
  {
    description:
      'Para os blogs, envie o documento completo. Use pontok-v1 para matérias, biddinghand-v1 para guias comerciais, pontok-radar-v1 para uma nota do Radar. Preserve datas, subtítulos, legendas, fontes, tabelas e chamadas. A capa é obrigatória nos artigos. O salvamento substitui a íntegra e retira a versão publicada até publish_post. Confira com get_post antes de publicar quando autorizado.',
    inputSchema: {
      ...key,
      format,
      sourceOrder: z
        .number()
        .int()
        .nonnegative()
        .optional()
        .describe('Índice original a partir de zero para desempate de data.'),
      document: z
        .record(z.string(), z.unknown())
        .describe('Objeto original do site, sem reduzir a Markdown.'),
      media: z
        .record(z.string(), z.unknown())
        .optional()
        .describe(
          'cover e opcionalmente thumbnail, social e original. Cada uma usa url, width e height de upload_image, alt e decorative. caption, credit e sourceName são opcionais.',
        ),
    },
    annotations: { destructiveHint: true, idempotentHint: true },
  },
  ({ site, slug, ...body }) =>
    call(`/admin/posts/${site}/${slug}/editorial`, 'PUT', body),
);
await server.connect(new StdioServerTransport());
