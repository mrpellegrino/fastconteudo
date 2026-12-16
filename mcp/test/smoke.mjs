import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
test('MCP SDK: listar ferramentas, salvar, ler, publicar e enviar imagem', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-mcp-'));
  const token = randomBytes(32).toString('hex');
  const port = 19000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  const backend = spawn(process.execPath, ['dist/main.js'], {
    cwd: resolve('../backend'),
    env: {
      ...process.env,
      ADMIN_TOKEN: token,
      DATA_DIR: directory,
      PORT: String(port),
    },
    stdio: 'ignore',
  });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [resolve('src/server.mjs')],
    env: {
      ...process.env,
      FASTCONTEUDO_URL: base + '/fastconteudo/',
      FASTCONTEUDO_TOKEN: token,
      FASTCONTEUDO_IMAGE_DIR: directory,
    },
  });
  const client = new Client({ name: 'fastconteudo-test', version: '1.0.0' });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        if ((await fetch(`${base}/health`)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await delay(100);
    }
    assert.ok(ready, 'API deve iniciar');
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 7);
    const key = { site: 'pontok', slug: 'teste-mcp' };
    const saved = await client.callTool({
      name: 'save_post',
      arguments: {
        ...key,
        title: 'Via MCP',
        excerpt: 'Resumo',
        content: 'Texto',
      },
    });
    assert.ok(!saved.isError);
    assert.equal(
      (await fetch(`${base}/api/v1/posts/pontok/teste-mcp`)).status,
      404,
    );
    const published = await client.callTool({
      name: 'publish_post',
      arguments: key,
    });
    assert.ok(!published.isError);
    assert.equal(
      (await fetch(`${base}/api/v1/posts/pontok/teste-mcp`)).status,
      200,
    );
    assert.ok(
      !(await client.callTool({ name: 'get_post', arguments: key })).isError,
    );
    assert.ok(
      !(
        await client.callTool({
          name: 'list_posts',
          arguments: { site: 'pontok' },
        })
      ).isError,
    );
    assert.ok(
      (
        await client.callTool({
          name: 'upload_image',
          arguments: { base64: 'bm90LWltYWdl' },
        })
      ).isError,
    );
    assert.ok(
      !(
        await client.callTool({
          name: 'upload_image',
          arguments: {
            base64:
              'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWVQAAAAASUVORK5CYII=',
          },
        })
      ).isError,
    );
    assert.ok(
      !(await client.callTool({ name: 'unpublish_post', arguments: key }))
        .isError,
    );
    const nativeKey = { site: 'biddinghand', slug: 'guia-editorial' };
    const image = await client.callTool({
      name: 'upload_image',
      arguments: {
        base64:
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWVQAAAAASUVORK5CYII=',
      },
    });
    const imageUrl = JSON.parse(image.content[0].text).url;
    const filename = 'teste-local.png';
    const png = await (await fetch(base + imageUrl)).arrayBuffer();
    await writeFile(join(directory, filename), Buffer.from(png));
    const local = await client.callTool({
      name: 'upload_image',
      arguments: { filename },
    });
    assert.deepEqual(JSON.parse(local.content[0].text), {
      url: imageUrl,
      width: 1,
      height: 1,
    });
    for (const args of [
      { filename: '../teste-local.png' },
      { filename: 'nao-existe.webp' },
      { filename, base64: 'YQ==' },
      {},
    ]) {
      assert.ok(
        (await client.callTool({ name: 'upload_image', arguments: args }))
          .isError,
      );
    }
    const native = {
      format: 'biddinghand-v1',
      document: {
        slug: nativeKey.slug,
        title: 'Guia editorial',
        summary: 'Resumo original',
        publishedAt: '2026-12-01',
        topic: 'vendas',
        category: 'Vendas',
        introduction: 'Introdução preservada',
        help: {
          obstacle: 'Dificuldade',
          solution: 'Ação',
          goal: 'conferir minha operação',
          memory: true,
        },
        sections: [
          {
            title: 'Uma etapa',
            paragraphs: ['Parágrafo'],
            dialogue: [['Pessoa', 'Fala original']],
            table: [
              ['Coluna', 'Valor'],
              ['Um', 'Dois'],
            ],
            source: { label: 'Fonte', url: 'https://example.com/fonte' },
            example: 'Exemplo',
            items: ['Uma ação'],
          },
        ],
      },
      media: {
        cover: {
          url: imageUrl,
          width: 1,
          height: 1,
          alt: '',
          decorative: true,
          caption: 'Ilustração',
          credit: 'Crédito original',
        },
      },
    };
    const nativeSaved = await client.callTool({
      name: 'save_editorial_post',
      arguments: { ...nativeKey, ...native },
    });
    assert.ok(!nativeSaved.isError, nativeSaved.content[0].text);
    const nativeRead = await client.callTool({
      name: 'get_post',
      arguments: nativeKey,
    });
    assert.deepEqual(JSON.parse(nativeRead.content[0].text).editorial, native);
    assert.ok(
      (
        await client.callTool({
          name: 'save_post',
          arguments: {
            ...nativeKey,
            title: 'Sem estrutura',
            excerpt: '',
            content: 'Reduzido',
          },
        })
      ).isError,
    );
    assert.ok(
      !(await client.callTool({ name: 'publish_post', arguments: nativeKey }))
        .isError,
    );
    assert.deepEqual(
      (
        await (
          await fetch(`${base}/api/v1/posts/biddinghand/guia-editorial`)
        ).json()
      ).editorial,
      native,
    );
    const listing = await (
      await fetch(`${base}/api/v1/posts?site=biddinghand`)
    ).json();
    assert.equal('editorial' in listing.data[0], false);
    assert.equal(listing.data[0].format, native.format);
    assert.deepEqual(listing.data[0].media, native.media);
    const radarKey = { site: 'pontok', slug: 'radar-nota' };
    const radar = {
      format: 'pontok-radar-v1',
      sourceOrder: 0,
      document: {
        title: 'Nota',
        summary: 'Contexto',
        date: '2026-12-01',
        outlet: 'Revista',
        author: 'Autora',
        url: 'https://example.org/noticia',
        feature: 'ponto',
        solution: 'Confira os registros no PontoK.',
        quote: 'Trecho',
        speaker: 'Fonte',
      },
    };
    assert.ok(
      !(
        await client.callTool({
          name: 'save_editorial_post',
          arguments: { ...radarKey, ...radar },
        })
      ).isError,
    );
    const radarRead = await client.callTool({
      name: 'get_post',
      arguments: radarKey,
    });
    assert.deepEqual(JSON.parse(radarRead.content[0].text).editorial, radar);
    const radarList = await client.callTool({
      name: 'list_posts',
      arguments: { site: 'pontok', format: 'pontok-radar-v1' },
    });
    assert.equal(JSON.parse(radarList.content[0].text).meta.total, 1);
  } finally {
    await client.close();
    if (backend.exitCode === null) {
      const exit = new Promise((resolve) => backend.once('exit', resolve));
      backend.kill();
      await exit;
    }
    await rm(directory, { recursive: true, force: true });
  }
});
