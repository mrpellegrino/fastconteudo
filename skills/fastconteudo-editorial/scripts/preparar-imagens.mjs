import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, open, readFile, unlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const usage = [
  'node preparar-imagens.mjs --entrada ARQUIVO --saida PASTA --slug SLUG',
  '[--capa 1280x720] [--thumb 640x360] [--foco center|north|south|east|west] [--sharp-dir PASTA]',
].join(' ');

function loadSharp(directory) {
  const roots = directory ? [resolve(directory)] : [
    fileURLToPath(new URL('../', import.meta.url)),
    join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node'),
    process.cwd(),
    resolve('backend'),
  ];
  const require = createRequire(import.meta.url);
  for (const root of roots) {
    const modulePath = join(root, 'node_modules', 'sharp');
    if (!existsSync(modulePath)) continue;
    try {
      return require(modulePath);
    } catch {
      if (directory) throw new Error('Confira se o Sharp indicado é compatível com o seu Node e sistema operacional.');
    }
  }
  throw new Error('Sharp indisponível. Use --sharp-dir com uma pasta confiável que contenha node_modules/sharp.');
}

function dimensions(size) {
  if (!/^[1-9]\d{0,4}x[1-9]\d{0,4}$/.test(size)) throw new Error('Use dimensões em pixels, como 1280x720.');
  const [width, height] = size.split('x').map(Number);
  if (width > 16383 || height > 16383 || width * height > 25_000_000) {
    throw new Error('Cada WebP admite até 16383 pixels por lado e 25 megapixels no total.');
  }
  return { width, height };
}

// O decodificador pode ler somente o primeiro quadro de um PNG animado.
function isAnimatedPng(data) {
  for (let i = 8; i + 12 <= data.length; i += data.readUInt32BE(i) + 12) {
    const chunk = data.toString('ascii', i + 4, i + 8);
    if (chunk === 'acTL') return true;
    if (chunk === 'IDAT') return false;
  }
  return false;
}

async function render(image, size, position, path) {
  const { data, info } = await image.clone().rotate()
    .resize({ ...size, position, fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 90, effort: 5 })
    .toBuffer({ resolveWithObject: true });
  if (info.width !== size.width || info.height !== size.height) {
    throw new Error(`A origem é pequena para ${size.width}x${size.height}. Gere uma arte maior ou reduza as dimensões.`);
  }
  if (data.length > 5 * 1024 * 1024) throw new Error('WebP acima de 5 MiB. Reduza as dimensões de saída.');
  const sha256 = createHash('sha256').update(data).digest('hex');
  return { data, metadata: { path, filename: basename(path), ...size, bytes: data.length, sha256 } };
}

async function savePair(outputs) {
  // Reserve os dois nomes antes de gravar. Em uma colisão, preserve os arquivos anteriores.
  const files = [];
  try {
    try {
      for (const { metadata: { path }, data } of outputs) {
        const handle = await open(path, 'wx', 0o600);
        files.push({ handle, path, data });
      }
      for (const file of files) await file.handle.writeFile(file.data);
    } finally {
      await Promise.all(files.map(file => file.handle.close()));
    }
  } catch (error) {
    for (const file of files) await unlink(file.path);
    if (error.code === 'EEXIST') throw new Error('Arquivo de saída já existe. Escolha outro slug ou pasta.');
    throw error;
  }
}

async function main() {
  const names = ['entrada', 'saida', 'slug', 'capa', 'thumb', 'foco', 'sharp-dir'];
  const options = Object.fromEntries(names.map(name => [name, { type: 'string' }]));
  const { values } = parseArgs({ options });
  const { entrada, saida, slug, capa = '1280x720', thumb = '640x360', foco = 'center' } = values;
  if (!entrada || !saida || !slug) throw new Error(usage);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || /^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug)) {
    throw new Error('Use um slug com letras minúsculas sem acentos, números e hífens entre palavras.');
  }
  if (!['center', 'north', 'south', 'east', 'west'].includes(foco)) throw new Error(usage);
  const coverSize = dimensions(capa);
  const thumbSize = dimensions(thumb);
  const sharp = loadSharp(values['sharp-dir']);
  const data = await readFile(entrada);
  const image = sharp(data);
  const { format, pages } = await image.metadata();
  const animated = pages > 1 || (format === 'png' && isAnimatedPng(data));
  if (animated || !['jpeg', 'png', 'webp', 'gif', 'heif'].includes(format)) {
    throw new Error('Use uma imagem estática, como PNG, JPEG ou WebP.');
  }
  const cover = await render(image, coverSize, foco, resolve(saida, slug + '.webp'));
  const thumbnail = await render(image, thumbSize, foco, resolve(saida, slug + '-thumb.webp'));
  await mkdir(saida, { recursive: true });
  await savePair([cover, thumbnail]);
  console.log(JSON.stringify({ cover: cover.metadata, thumbnail: thumbnail.metadata }));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
