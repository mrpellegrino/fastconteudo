import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

function clientAuth(pair) {
  return (
    'Basic ' +
    Buffer.from(pair.clientId + ':' + pair.clientSecret).toString('base64')
  );
}

test('API: autorização, isolamento, publicação, mídia, concorrência e persistência', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-test-'));
  let token;
  const username = 'admin',
    password = randomBytes(32).toString('hex');
  const port = 19000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  let child;
  let output = '';
  async function start() {
    output = '';
    child = spawn(process.execPath, ['dist/main.js'], {
      env: {
        ...process.env,
        ADMIN_USERNAME: username,
        ADMIN_PASSWORD: password,
        DATA_DIR: directory,
        PORT: String(port),
        HOST: '127.0.0.1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    let ready = false;
    for (let attempt = 0; attempt < 400; attempt++) {
      if (child.exitCode !== null) throw new Error(`API encerrou: ${output}`);
      try {
        if ((await fetch(`${base}/health`)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await delay(100);
    }
    if (!ready) throw new Error(`API não iniciou: ${output}`);
    if (token) assert.equal((await request('/admin/sites')).status, 401);
    const login = await request(
      '/fastconteudo/admin/login',
      'POST',
      { username, password },
      false,
    );
    assert.equal(login.status, 200);
    assert.match(login.headers.get('cache-control'), /no-store/);
    token = (await login.json()).token;
    assert.ok(token);
  }
  async function stop() {
    if (child && child.exitCode === null) {
      const exit = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await exit;
    }
  }
  async function request(
    path,
    method = 'GET',
    body,
    auth = true,
    extraHeaders = {},
  ) {
    return fetch(`${base}${path}`, {
      method,
      headers: {
        ...extraHeaders,
        ...(auth
          ? {
              Authorization:
                typeof auth === 'object'
                  ? clientAuth(auth)
                  : `Bearer ${auth === true ? token : auth}`,
            }
          : {}),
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
    const oldKey = randomBytes(32).toString('hex');
    const registryFile = join(directory, 'sites.json');
    await writeFile(
      registryFile,
      JSON.stringify({
        schemaVersion: 1,
        sites: ['pontok', 'biddinghand'].map((id) => ({
          id,
          name: id,
          origins: [],
          apiKeyHash:
            id === 'pontok'
              ? createHash('sha256').update(oldKey).digest('hex')
              : null,
          secretHash: null,
        })),
      }),
    );
    for (const schemaVersion of [1, 2]) {
      await writeFile(db, JSON.stringify({ schemaVersion, posts: [legacy] }));
      await start();
      assert.deepEqual(JSON.parse(await readFile(db, 'utf8')), {
        schemaVersion: 3,
        posts: [legacy],
      });
      if (schemaVersion === 1) await stop();
    }
    const rotate = async (id, key = 'both') => {
      const response = await request('/admin/sites/' + id + '/rotate', 'POST', {
        key,
      });
      assert.equal(response.status, 201);
      return response.json();
    };
    const registry = await request('/fastconteudo/admin/sites');
    assert.match(registry.headers.get('cache-control'), /no-store/);
    assert.deepEqual(
      (await registry.json()).data.map((s) => [
        s.id,
        !!s.clientId,
        s.hasSecret,
      ]),
      [
        ['pontok', false, false],
        ['biddinghand', false, false],
      ],
    );
    assert.equal(
      JSON.parse(await readFile(registryFile, 'utf8')).schemaVersion,
      2,
    );
    const path = '/api/v1/posts?site=pontok';
    assert.equal((await request(path, 'GET', null, oldKey)).status, 200);
    const initial = await request('/admin/sites/pontok/client', 'POST', {});
    assert.equal(initial.status, 201);
    const creds = await initial.json();
    assert.equal(
      (await request('/admin/sites/pontok/client', 'POST', {})).status,
      409,
    );
    assert.equal((await request(path, 'GET', null, oldKey)).status, 200);
    assert.equal((await request(path, 'GET', null, creds)).status, 200);
    await request('/admin/sites/pontok/revoke', 'POST', { key: 'apiKey' });
    assert.equal((await request(path, 'GET', null, oldKey)).status, 401);
    assert.equal((await request(path, 'GET', null, creds)).status, 200);
    for (const wrong of [
      { username, password: 'x' },
      { username: 'x', password },
    ]) {
      assert.equal(
        (await request('/admin/login', 'POST', wrong, false)).status,
        401,
      );
    }
    const other = await request(
      '/admin/login',
      'POST',
      { username, password },
      false,
    );
    const session = (await other.json()).token;
    assert.equal(
      (await request('/admin/logout', 'POST', null, session)).status,
      204,
    );
    assert.equal(
      (await request('/admin/sites', 'GET', null, session)).status,
      401,
    );
    const pontok = await rotate('pontok');
    assert.equal((await request(path, 'GET', null, creds)).status, 401);
    const biddinghand = await rotate('biddinghand');
    for (const invalid of [
      pontok.clientSecret,
      pontok.clientId,
      { ...pontok, clientSecret: biddinghand.clientSecret },
      { ...biddinghand, clientSecret: pontok.clientSecret },
    ]) {
      assert.equal(
        (await request('/api/v1/posts', 'GET', null, invalid)).status,
        401,
      );
    }
    assert.equal(
      (
        await request(
          '/api/v1/posts?site=pontok&site=biddinghand',
          'GET',
          null,
          pontok,
        )
      ).status,
      401,
    );
    assert.equal(
      (await (await request('/api/v1/posts', 'GET', null, biddinghand)).json())
        .meta.total,
      1,
    );
    assert.equal(
      (await (await request('/api/v1/posts', 'GET', null, pontok)).json()).meta
        .total,
      0,
    );
    const third = await checkSites(request, data, pontok, biddinghand, rotate);
    const registryPath = join(directory, 'sites.json');
    const registryText = await readFile(registryPath, 'utf8');
    assert.ok(!registryText.includes(token));
    for (const pair of [pontok, biddinghand, third]) {
      assert.ok(!registryText.includes(pair.clientSecret));
      assert.ok(!registryText.includes(pair.secret));
    }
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
      401,
    );
    assert.deepEqual(
      await (
        await request(
          '/api/v1/posts/biddinghand/anterior',
          'GET',
          undefined,
          biddinghand,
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
    assert.equal((await request('/api/v1/posts?site=outro')).status, 401);
    assert.equal(
      (
        await request(
          '/api/v1/posts?site=pontok&page=0',
          'GET',
          undefined,
          pontok,
        )
      ).status,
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
      (await request('/api/v1/posts/pontok/teste', 'GET', undefined, pontok))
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
      await request('/api/v1/posts?site=pontok', 'GET', undefined, pontok)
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
          biddinghand,
        )
      ).status,
      404,
    );
    const png =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWP4z8AAAAMBAQCc479ZAAAAAElFTkSuQmCC';
    assert.equal(
      (
        await request('/admin/media', 'POST', {
          base64: Buffer.from('<svg/>').toString('base64'),
        })
      ).status,
      400,
    );
    assert.equal(
      (await request('/admin/media', 'POST', { base64: png.slice(0, -25) }))
        .status,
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
      (await request('/api/v1/posts/pontok/teste', 'GET', undefined, pontok))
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
    assert.equal(
      (await request('/api/v1/posts/blog-3/estreia', 'GET', undefined, third))
        .status,
      200,
    );
    assert.equal(
      (
        await request(
          '/admin/posts/blog-3/estreia',
          'GET',
          undefined,
          third.secret,
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await request(
          '/admin/posts?site=biddinghand',
          'GET',
          undefined,
          biddinghand.secret,
        )
      ).status,
      401,
    );
    assert.equal(
      (
        await request(
          '/admin/posts?site=pontok',
          'GET',
          undefined,
          pontok.secret,
        )
      ).status,
      200,
    );
    const post = await (
      await request('/api/v1/posts/pontok/teste', 'GET', undefined, pontok)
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
      (await request('/api/v1/posts/pontok/teste', 'GET', undefined, pontok))
        .status,
      404,
    );
    await stop();
    const incomplete = JSON.parse(registryText);
    incomplete.sites = incomplete.sites.filter((site) => site.id !== 'blog-3');
    await writeFile(registryPath, JSON.stringify(incomplete));
    await assert.rejects(start, /Post sem site cadastrado/);
    await writeFile(registryPath, 'null');
    await assert.rejects(start, /Cadastro de sites vazio/);
    assert.equal(await readFile(registryPath, 'utf8'), 'null');
  } finally {
    await stop();
    await rm(directory, { recursive: true, force: true });
  }
});

async function checkSites(request, data, pontok, biddinghand, rotate) {
  const admin = '/admin/sites';
  const third = {
    id: 'blog-3',
    name: '  Meu novo blog  ',
    origins: ['https://noticias.example.org/'],
  };
  const adminPath = '/admin/posts/blog-3/estreia';
  const posts = '/api/v1/posts?site=blog-3';
  const detail = '/api/v1/posts/blog-3/estreia';
  const get = (path, auth, headers) =>
    request(path, 'GET', undefined, auth, headers);

  for (const auth of [false, pontok, pontok.secret]) {
    assert.equal((await get(admin, auth)).status, 401);
    assert.equal((await request(admin, 'POST', third, auth)).status, 401);
    assert.equal(
      (await request(admin + '/pontok/rotate', 'POST', { key: 'both' }, auth))
        .status,
      401,
    );
    assert.equal(
      (await request(admin + '/pontok/revoke', 'POST', { key: 'both' }, auth))
        .status,
      401,
    );
  }
  for (const changes of [
    { id: 'a--b' },
    { id: 'a'.repeat(65) },
    { name: ' ' },
    { origins: ['*'] },
    { origins: ['https://example.org/foo'] },
    { origins: ['http://example.org'] },
    { origins: null },
    { clientId: 'escolhido' },
    { clientSecret: 'escolhido' },
    { apiKey: 'escolhida' },
  ]) {
    assert.equal(
      (await request(admin, 'POST', { ...third, ...changes })).status,
      400,
    );
  }
  assert.equal(
    (await request('/admin/posts/nao-cadastrado/estreia', 'PUT', data)).status,
    400,
  );
  const created = await Promise.all([
    request(admin, 'POST', third),
    request(admin, 'POST', third),
  ]);
  assert.deepEqual(created.map((r) => r.status).sort(), [201, 409]);
  const response = created.find((r) => r.ok);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const pair = await response.json();
  const { site, clientId, clientSecret, secret } = pair;
  const allowed = 'https://noticias.example.org';
  assert.deepEqual(site, {
    id: third.id,
    name: 'Meu novo blog',
    origins: [allowed],
    clientId,
    hasSecret: true,
  });
  assert.equal(
    new Set([
      clientSecret,
      secret,
      pontok.clientSecret,
      pontok.secret,
      biddinghand.clientSecret,
      biddinghand.secret,
    ]).size,
    6,
  );
  assert.equal(clientSecret.length >= 43 && secret.length >= 43, true);
  const listed = await (await request(admin)).json();
  assert.deepEqual(
    listed.data.find((s) => s.id === third.id),
    site,
  );
  assert.equal(listed.data.length, 3);
  for (const auth of [false, secret, pontok, pontok.secret, true]) {
    assert.equal((await get(posts, auth)).status, 401);
    assert.equal((await get(detail, auth)).status, 401);
  }
  for (const auth of [false, pair, pontok.secret]) {
    assert.equal((await request(adminPath, 'PUT', data, auth)).status, 401);
    assert.equal((await get(adminPath, auth)).status, 401);
    assert.equal((await get('/admin/posts?site=blog-3', auth)).status, 401);
    assert.equal(
      (await request(adminPath + '/publish', 'POST', null, auth)).status,
      401,
    );
  }
  assert.equal((await request('/admin/media', 'POST', {}, secret)).status, 401);
  assert.equal(
    (await request('/admin/media?site=pontok', 'POST', {}, secret)).status,
    401,
  );
  assert.equal((await get(adminPath, secret, { Origin: allowed })).status, 403);
  assert.equal((await request(adminPath, 'PUT', data, secret)).status, 200);
  assert.equal((await get(detail, pair)).status, 404);
  assert.equal((await (await get(posts, pair)).json()).meta.total, 0);
  assert.equal(
    (await request(adminPath + '/publish', 'POST', null, secret)).status,
    201,
  );
  assert.equal((await get(detail, pair, { Origin: allowed })).status, 403);
  const read = await get('/fastconteudo' + detail, pair);
  assert.equal(read.status, 200);
  assert.equal((await read.json()).content, data.content);
  assert.match(read.headers.get('cache-control'), /private, no-store/);

  assert.equal((await (await get(posts, pair)).json()).meta.total, 1);
  const blocked = await get(posts, pair, {
    Origin: 'https://outro.example.org',
  });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get('access-control-allow-origin'), null);
  const preflight = await request(posts, 'OPTIONS', null, false, {
    Origin: allowed,
    'Access-Control-Request-Method': 'GET',
    'Access-Control-Request-Headers': 'authorization',
  });
  assert.equal(preflight.headers.get('access-control-allow-origin'), allowed);
  const changed = { name: 'Nova redação', origins: [] };
  assert.equal(
    (await request(admin + '/blog-3', 'PUT', changed, secret)).status,
    401,
  );
  assert.deepEqual(
    await (await request(admin + '/blog-3', 'PUT', changed)).json(),
    { ...site, ...changed },
  );
  assert.equal((await get(detail, pair, { Origin: allowed })).status, 403);
  assert.equal((await get(posts, pair)).status, 200);
  const {
    site: _site,
    slug,
    ...item
  } = JSON.parse(
    await readFile(
      new URL('../../docs/exemplos/radar.json', import.meta.url),
      'utf8',
    ),
  );
  item.document.url = 'https://www.gov.br/trabalho-e-emprego/pt-br';
  const edit = '/admin/posts/blog-3/' + slug;
  const schemaPath = '/admin/posts/blog-3/schema/pontok-radar-v1';
  assert.equal((await get(schemaPath, pontok.secret)).status, 401);
  assert.equal((await get(schemaPath, pair)).status, 401);
  assert.equal((await get(schemaPath, secret)).status, 200);
  assert.equal(
    (await get('/admin/posts/pontok/schema/biddinghand-v1', pontok.secret))
      .status,
    400,
  );
  for (const operation of ['validate', 'preview', 'revision']) {
    for (const unauthorized of [pair, pontok.secret, false])
      assert.equal(
        (await request(edit + '/' + operation, 'POST', item, unauthorized))
          .status,
        401,
      );
  }
  const preview = await (
    await request(edit + '/preview', 'POST', item, secret)
  ).json();
  assert.equal(preview.valid, true);
  assert.equal(preview.expectedVersion, 'new');
  assert.equal((await get(edit, secret)).status, 404);
  assert.equal(
    (
      await request(
        edit + '/revision?expectedVersion=new',
        'POST',
        item,
        secret,
      )
    ).status,
    409,
  );
  const feed = posts + '&format=pontok-radar-v1';
  const batch = feed + '&include=editorial&pageSize=100';
  assert.equal(
    (await request(edit + '/editorial', 'PUT', item, secret)).status,
    200,
  );
  assert.equal((await (await get(batch, pair)).json()).data.length, 0);
  assert.equal(
    (await request(edit + '/publish', 'POST', null, secret)).status,
    201,
  );
  assert.equal((await get(batch, pontok)).status, 401);
  assert.equal((await get(feed + '&include=other', pair)).status, 400);
  assert.equal(
    (await (await get(feed, pair)).json()).data[0].editorial,
    undefined,
  );
  const { data: entries, meta } = await (await get(batch, pair)).json();
  assert.equal(meta.total, 1);
  assert.deepEqual(entries[0].editorial, item);
  assert.equal(entries[0].content, undefined);
  const initial = await (await get(edit, secret)).json();
  const version = encodeURIComponent(initial.updatedAt);
  assert.equal(
    (await request(edit + '/revision', 'POST', item, secret)).status,
    409,
  );
  const writes = await Promise.all(
    ['Primeira revisão da matéria', 'Segunda revisão da matéria'].map((title) =>
      request(
        edit + '/revision?expectedVersion=' + version,
        'POST',
        { ...item, document: { ...item.document, title } },
        secret,
      ),
    ),
  );
  assert.deepEqual(writes.map((w) => w.status).sort(), [200, 409]);
  const revised = await (await get(edit, secret)).json();
  assert.equal(revised.status, 'published');
  assert.equal(revised.publishedAt, initial.publishedAt);
  assert.notEqual(revised.updatedAt, initial.updatedAt);
  assert.equal(
    (
      await request(
        edit + '/editorial?expectedVersion=' + version,
        'PUT',
        item,
        secret,
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await request(
        edit + '/unpublish?expectedVersion=' + version,
        'POST',
        null,
        secret,
      )
    ).status,
    409,
  );
  assert.deepEqual(await (await get(edit, secret)).json(), revised);
  await request(edit + '/unpublish', 'POST', null, secret);
  assert.equal((await (await get(batch, pair)).json()).data.length, 0);
  const [reader, writer] = await Promise.all([
    rotate('blog-3', 'client'),
    rotate('blog-3', 'secret'),
  ]);
  assert.ok(
    reader.clientSecret &&
      !reader.secret &&
      writer.secret &&
      !writer.clientSecret,
  );
  assert.equal((await get(detail, pair)).status, 401);
  assert.equal((await get(adminPath, secret)).status, 401);
  assert.equal((await get(detail, reader)).status, 200);
  assert.equal((await get(adminPath, writer.secret)).status, 200);
  const revoked = await request(admin + '/biddinghand/revoke', 'POST', {
    key: 'secret',
  });
  assert.deepEqual(await revoked.json(), {
    site: { ...biddinghand.site, hasSecret: false },
  });
  assert.equal(
    (await get('/admin/posts?site=biddinghand', biddinghand.secret)).status,
    401,
  );
  assert.equal(
    (await get('/api/v1/posts?site=biddinghand', biddinghand)).status,
    200,
  );
  await request(admin + '/blog-3/revoke', 'POST', { key: 'both' });
  assert.equal((await get(detail, reader)).status, 401);
  assert.equal((await get(adminPath, writer.secret)).status, 401);
  return rotate('blog-3');
}
