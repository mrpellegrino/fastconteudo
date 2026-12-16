import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

test('API: autorização, isolamento, publicação, mídia, concorrência e persistência', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-test-'));
  const token = randomBytes(32).toString('hex');
  const port = 19000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  let child;
  let output = '';
  async function start() {
    child = spawn(process.execPath, ['dist/main.js'], {
      env: {
        ...process.env,
        ADMIN_TOKEN: token,
        DATA_DIR: directory,
        PORT: String(port),
        HOST: '127.0.0.1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) throw new Error(`API encerrou: ${output}`);
      try {
        if ((await fetch(`${base}/health`)).ok) return;
      } catch {}
      await delay(100);
    }
    throw new Error(`API não iniciou: ${output}`);
  }
  async function stop() {
    if (child && child.exitCode === null) {
      const exit = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await exit;
    }
  }
  async function request(path, method = 'GET', body, auth = true) {
    return fetch(`${base}${path}`, {
      method,
      headers: {
        ...(auth ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  const data = {
    title: 'Teste de integração',
    excerpt: 'Resumo',
    content: '## Texto\nConteúdo em Markdown',
    tags: ['teste'],
  };
  try {
    const legacy = {
      ...data,
      site: 'biddinghand',
      slug: 'anterior',
      status: 'published',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
      publishedAt: '2026-01-01',
    };
    const db = join(directory, 'posts.json');
    await writeFile(db, JSON.stringify({ schemaVersion: 1, posts: [legacy] }));
    await start();
    const redirect = await fetch(base + '/fastconteudo', {
      redirect: 'manual',
    });
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.get('location'), '/fastconteudo/');
    assert.equal(
      (await request('/fastconteudo/health', 'GET', undefined, false)).status,
      200,
    );
    assert.equal(
      (
        await request(
          '/fastconteudo/admin/posts?site=pontok',
          'GET',
          undefined,
          false,
        )
      ).status,
      401,
    );
    assert.equal(
      (await request('/fastconteudo/admin/posts?site=pontok')).status,
      200,
    );
    assert.equal(
      (await request('/fastconteudo/api/v1/posts?site=invalido')).status,
      400,
    );
    assert.deepEqual(JSON.parse(await readFile(db, 'utf8')), {
      schemaVersion: 2,
      posts: [legacy],
    });
    assert.deepEqual(
      await (
        await request(
          '/api/v1/posts/biddinghand/anterior',
          'GET',
          undefined,
          false,
        )
      ).json(),
      legacy,
    );
    assert.equal(
      (await request('/admin/posts?site=pontok', 'GET', undefined, false))
        .status,
      401,
    );
    assert.equal(
      (
        await fetch(base + '/admin/posts?site=pontok', {
          headers: { authorization: token },
        })
      ).status,
      401,
    );
    assert.equal((await request('/api/v1/posts?site=outro')).status, 400);
    assert.equal(
      (await request('/api/v1/posts?site=pontok&page=0')).status,
      400,
    );
    assert.equal(
      (
        await request('/admin/posts/pontok/teste', 'PUT', {
          ...data,
          status: 'published',
        })
      ).status,
      400,
    );
    assert.equal(
      (await request('/admin/posts/pontok/teste', 'PUT', data)).status,
      200,
    );
    assert.equal(
      (await request('/api/v1/posts/pontok/teste', 'GET', undefined, false))
        .status,
      404,
    );
    await request('/admin/posts/biddinghand/teste', 'PUT', {
      ...data,
      title: 'Outro site',
    });
    assert.equal(
      (await request('/admin/posts/pontok/teste/publish', 'POST')).status,
      201,
    );
    let list = await (
      await request('/api/v1/posts?site=pontok', 'GET', undefined, false)
    ).json();
    assert.equal(list.meta.total, 1);
    assert.equal(list.data[0].title, data.title);
    assert.equal('content' in list.data[0], false);
    assert.equal(
      (
        await request(
          '/api/v1/posts/biddinghand/teste',
          'GET',
          undefined,
          false,
        )
      ).status,
      404,
    );
    const png =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWVQAAAAASUVORK5CYII=';
    assert.equal(
      (
        await request('/admin/media', 'POST', {
          base64: Buffer.from('<svg/>').toString('base64'),
        })
      ).status,
      400,
    );
    const upload = await request('/admin/media', 'POST', { base64: png });
    assert.equal(upload.status, 201);
    const { url } = await upload.json();
    assert.equal(
      (await request(url, 'GET', undefined, false)).headers.get('content-type'),
      'image/png',
    );
    assert.equal(
      (await request(url, 'GET', undefined, false)).headers.get(
        'cross-origin-resource-policy',
      ),
      'cross-origin',
    );
    await writeFile(join(directory, url.slice(1)), 'truncated');
    assert.equal(
      (await request('/admin/media', 'POST', { base64: png })).status,
      201,
    );
    assert.deepEqual(
      Buffer.from(
        await (await request(url, 'GET', undefined, false)).arrayBuffer(),
      ),
      Buffer.from(png, 'base64'),
    );
    assert.equal(
      (await request('/admin/media', 'POST', { base64: png }, false)).status,
      401,
    );
    await request('/admin/posts/pontok/teste', 'PUT', {
      ...data,
      coverImage: url,
    });
    assert.equal(
      (await request('/api/v1/posts/pontok/teste', 'GET', undefined, false))
        .status,
      404,
    );
    await request('/admin/posts/pontok/teste/publish', 'POST');
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        request(`/admin/posts/pontok/concorrente-${index}`, 'PUT', data),
      ),
    );
    assert.ok(results.every((result) => result.ok));
    await stop();
    await start();
    const post = await (
      await request('/api/v1/posts/pontok/teste', 'GET', undefined, false)
    ).json();
    assert.equal(post.content, data.content);
    assert.equal(post.coverImage, url);
    assert.equal((await request(url, 'GET', undefined, false)).status, 200);
    list = await (
      await request('/admin/posts?site=pontok&pageSize=3&page=2')
    ).json();
    assert.equal(list.meta.total, 9);
    assert.equal(list.data.length, 3);
    await request('/admin/posts/pontok/teste/unpublish', 'POST');
    assert.equal(
      (await request('/api/v1/posts/pontok/teste', 'GET', undefined, false))
        .status,
      404,
    );
  } finally {
    await stop();
    await rm(directory, { recursive: true, force: true });
  }
});
