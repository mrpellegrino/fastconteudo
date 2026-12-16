import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
await mkdir(new URL('mcp/uploads/', root), { recursive: true });
async function ensure(path, contents) {
  try {
    await writeFile(new URL(path, root), contents, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}
await ensure(
  'backend/.env',
  `ADMIN_TOKEN=${randomBytes(32).toString('hex')}\nPORT=3410\nHOST=127.0.0.1\nDATA_DIR=./data\nCORS_ORIGINS=http://localhost:3411,http://127.0.0.1:3411,http://localhost:3410\n`,
);
const backend = await readFile(new URL('backend/.env', root), 'utf8');
const token = backend.match(/^ADMIN_TOKEN=(.+)$/m)?.[1]?.trim();
if (!token || token.length < 32)
  throw new Error('Configure ADMIN_TOKEN em backend/.env.');
await ensure(
  'mcp/.env',
  `FASTCONTEUDO_URL=http://127.0.0.1:3410\nFASTCONTEUDO_TOKEN=${token}\n`,
);
await ensure('frontend/.env', 'VITE_API_URL=http://localhost:3410\n');
console.log(
  `Configuração local pronta em ${fileURLToPath(root)}. Chave somente em backend/.env e mcp/.env (ignorados pelo Git).`,
);
