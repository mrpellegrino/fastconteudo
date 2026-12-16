import { createServer } from './tools.mjs';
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

const fixedSite = process.env.FASTCONTEUDO_SITE;

const uploadDir =
  process.env.FASTCONTEUDO_IMAGE_DIR ||
  fileURLToPath(new URL('../uploads/', import.meta.url));

function localUpload(server, { site, call }) {
  server.registerTool(
    'upload_image',
    {
      description:
        'Envia PNG, JPEG ou WebP de até 5 MiB. Consulte qualityRules em get_editorial_guidelines para a capa e as imagens internas. Passe filename de mcp/uploads (ou FASTCONTEUDO_IMAGE_DIR) ou base64. Com token do site, informe site ou configure FASTCONTEUDO_SITE. Retorna url, width, height. A imagem é pública mesmo em rascunho.',
      inputSchema: {
        site,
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
}
const server = createServer({
  target,
  token,
  fixedSite,
  access: 'write',
  localUpload,
});
await server.connect(new StdioServerTransport());
