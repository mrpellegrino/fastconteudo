import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const api = fileURLToPath(new URL('../dist/main.js', import.meta.url));
const prefix = '/fastconteudo';
const manage = '/admin/sites/pontok/connections';
const other = '/admin/sites/biddinghand/connections';
const drafts = '/admin/posts?site=pontok';
const article = '/admin/posts/pontok/turnos';
const media = '/admin/media?site=pontok';
const day = 86_400_000;
const denied = [401, 403];
const unavailable = [...denied, 404, 409, 410];
const choices = { name: 'Revisor', access: 'read', days: 90 };
const markdown = {
  title: 'Plantões',
  excerpt: 'Como organizar plantões',
  content: 'Texto de ensaio',
  tags: [],
};
const image = {
  base64:
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWP4z8AAAAMBAQCc479ZAAAAAElFTkSuQmCC',
};

async function localOrigin() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return 'http://127.0.0.1:' + port;
}

async function fixture(t) {
  const origin = await localOrigin();
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-connections-'));
  const credentials = {
    username: 'admin',
    password: randomBytes(32).toString('hex'),
  };
  const secrets = new Set([credentials.password]);
  let logs = '';
  let child;
  let admin;

  function remember(value) {
    assert.ok(typeof value === 'string' && value.length >= 32);
    assert.ok(!secrets.has(value), 'Cada credencial deve ser independente');
    secrets.add(value);
    return value;
  }
  function noSecrets(text) {
    for (const value of secrets) {
      assert.ok(!text.includes(value), 'Uma credencial apareceu em texto puro');
    }
  }
  async function request(path, auth, method = 'GET', data, headers = {}) {
    return fetch(origin + path, {
      method,
      headers: {
        ...(auth && { Authorization: 'Bearer ' + auth }),
        ...(data && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      redirect: 'manual',
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
  }
  async function check(expected, ...args) {
    const response = await request(...args);
    assert.ok(
      [expected].flat().includes(response.status),
      (args[2] ?? 'GET') + ' ' + args[0] + ' retornou HTTP ' + response.status,
    );
    return response;
  }
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const closed = once(child, 'close');
    child.kill();
    await closed;
  }
  t.after(async () => {
    await stop();
    await rm(directory, { recursive: true, force: true });
    noSecrets(logs);
  });
  async function start(daysLater = 0) {
    await stop();
    // Só o processo de ensaio avança no tempo. O volume permanece intacto.
    const clock =
      "import {mock} from 'node:test'; mock.timers.enable({apis:['Date'],now:Date.now()+" +
      daysLater * day +
      '});';
    const args = daysLater
      ? ['--import', 'data:text/javascript,' + encodeURIComponent(clock), api]
      : [api];
    child = spawn(process.execPath, args, {
      cwd: directory,
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: new URL(origin).port,
        ADMIN_USERNAME: credentials.username,
        ADMIN_PASSWORD: credentials.password,
        DATA_DIR: directory,
        FRONTEND_DIR: '',
        CORS_ORIGINS: origin,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (chunk) => (logs += chunk));
    for (let attempt = 0; attempt < 500; attempt++) {
      if (child.exitCode !== null)
        assert.fail('A API de ensaio encerrou ao iniciar');
      if (
        await request('/health').then(
          (r) => r.ok,
          () => false,
        )
      ) {
        const response = await check(
          200,
          prefix + '/admin/login',
          null,
          'POST',
          credentials,
        );
        admin = remember((await response.json()).token);
        return;
      }
      await delay(100);
    }
    assert.fail('A API de ensaio não iniciou a tempo');
  }
  async function issue(access, days) {
    const name = 'IA ' + access + ' ' + days;
    const response = await check(201, prefix + manage, admin, 'POST', {
      name,
      access,
      days,
    });
    assert.match(response.headers.get('cache-control'), /no-store/);
    const { connection, setupPath } = await response.json();
    const { id, createdAt, expiresAt, setupExpiresAt } = connection;
    assert.equal(connection.site, 'pontok');
    assert.equal(connection.name, name);
    assert.equal(connection.access, access);
    assert.equal(connection.status, 'pending');
    assert.equal(connection.activatedAt, null);
    assert.equal(connection.lastUsedAt, null);
    assert.equal(connection.revokedAt, null);
    assert.ok(
      Math.abs(Date.parse(expiresAt) - Date.parse(createdAt) - days * day) <
        1000,
    );
    assert.ok(
      Math.abs(Date.parse(setupExpiresAt) - Date.parse(createdAt) - 900_000) <
        1000,
    );
    const guide = '/mcp/agent/' + id + '.md';
    const activate = '/mcp/agent/' + id + '/activate';
    const [path, fragment] = setupPath.split('#');
    assert.ok('/' + path === guide && fragment.startsWith('fc_setup_'));
    const secret = remember(fragment);
    noSecrets(JSON.stringify(connection));
    return { id, guide, activate, secret, expiresAt, access };
  }
  async function list() {
    const { data } = await (await check(200, manage, admin)).json();
    noSecrets(JSON.stringify(data));
    for (const row of data) {
      assert.equal(row.site, 'pontok');
      assert.ok(
        Object.keys(row).every(
          (key) => !/(secret|token|hash|setupPath)/i.test(key),
        ),
      );
    }
    return new Map(data.map((c) => [c.id, c]));
  }
  async function redeem(link) {
    const responses = await Promise.all(
      ['', prefix].map((base) =>
        request(base + link.activate, link.secret, 'POST'),
      ),
    );
    assert.equal(
      responses.filter((r) => r.ok).length,
      1,
      'Resgate único mesmo em concorrência',
    );
    assert.ok(unavailable.includes(responses.find((r) => !r.ok).status));
    const success = responses.find((r) => r.ok);
    assert.match(success.headers.get('cache-control'), /no-store/);
    const grant = await success.json();
    assert.equal(grant.site, 'pontok');
    assert.equal(grant.expiresAt, link.expiresAt);
    assert.equal(grant.access, link.access);
    const token = remember(grant.token);
    await check(unavailable, link.activate, link.secret, 'POST');
    await check(404, link.guide);
    return token;
  }
  async function revoke(id) {
    const revoked = await (
      await check([200, 201], manage + '/' + id + '/revoke', admin, 'POST')
    ).json();
    noSecrets(JSON.stringify(revoked));
    assert.equal(revoked.id, id);
    assert.equal(revoked.status, 'revoked');
    assert.ok(Date.parse(revoked.revokedAt));
  }
  async function checkDisk() {
    for (const name of ['mcp-connections.json', 'sites.json', 'posts.json'])
      noSecrets(await readFile(join(directory, name), 'utf8'));
  }
  await start();
  return {
    check,
    origin,
    admin,
    start,
    remember,
    noSecrets,
    issue,
    list,
    redeem,
    revoke,
    checkDisk,
  };
}

test('Conexões MCP por site, do link privado até a revogação', async (t) => {
  const {
    check,
    origin,
    admin,
    start,
    remember,
    noSecrets,
    issue,
    list,
    redeem,
    revoke,
    checkDisk,
  } = await fixture(t);
  const previous = await (
    await check(201, '/admin/sites/pontok/rotate', admin, 'POST', {
      key: 'both',
    })
  ).json();
  const automation = remember(previous.secret);
  const client = remember(previous.clientSecret);
  const basic =
    'Basic ' +
    remember(Buffer.from(previous.clientId + ':' + client).toString('base64'));
  assert.equal((await list()).size, 0);
  for (const invalid of [
    { name: ' ' },
    { name: 'x'.repeat(61) },
    { access: 'admin' },
    { days: 1 },
    { site: 'biddinghand' },
  ])
    await check(400, manage, admin, 'POST', { ...choices, ...invalid });
  await check(
    [400, 404],
    '/admin/sites/ausente/connections',
    admin,
    'POST',
    choices,
  );
  await check(denied, manage, null, 'GET', null, { Authorization: basic });
  const reader = await issue('read', 90);
  const writer = await issue('write', 30);
  await checkDisk();
  for (const path of [reader.guide, prefix + reader.guide]) {
    const guide = await check(200, path);
    assert.match(guide.headers.get('content-type'), /text\/markdown/);
    assert.match(guide.headers.get('cache-control'), /no-store/);
    assert.equal(guide.headers.get('referrer-policy'), 'no-referrer');
    const text = await guide.text();
    noSecrets(text);
    assert.match(text, /get_site_config/);
    assert.match(text, /activate/);
  }
  const browser = { Origin: origin };
  await check(denied, reader.activate, reader.secret, 'POST', null, browser);
  await check(unavailable, reader.activate, writer.secret, 'POST');
  await check(unavailable, reader.activate, null, 'POST');
  await check(denied, drafts, reader.secret);
  assert.equal((await list()).get(reader.id).status, 'pending');
  const read = await redeem(reader);
  const write = await redeem(writer);
  const ownRevoke = manage + '/' + reader.id + '/revoke';
  for (const credential of [null, automation, read, write]) {
    await check(denied, manage, credential);
    await check(denied, manage, credential, 'POST', choices);
    await check(denied, ownRevoke, credential, 'POST');
  }
  await check([403, 404], other + '/' + reader.id + '/revoke', admin, 'POST');
  assert.equal((await (await check(200, other, admin)).json()).data.length, 0);
  const rpc = { jsonrpc: '2.0', id: 1, method: 'tools/list' };
  const accept = { Accept: 'application/json, text/event-stream' };
  await check(405, '/mcp', read);
  await check(denied, '/mcp', null, 'POST', rpc, accept);
  await check(denied, '/mcp', read, 'POST', rpc, { ...accept, ...browser });
  const response = await check(200, prefix + '/mcp', read, 'POST', rpc, accept);
  const catalog = await response.json();
  noSecrets(JSON.stringify(catalog));
  assert.ok(
    catalog.result.tools.some((tool) => tool.name === 'get_site_config'),
  );
  await check(200, article, write, 'PUT', markdown);
  for (const credential of [read, write]) {
    await check(200, prefix + article, credential);
    await check(denied, article, credential, 'GET', null, browser);
    await check(denied, '/admin/posts?site=biddinghand', credential);
    await check(
      denied,
      '/admin/posts/biddinghand/turnos',
      credential,
      'PUT',
      markdown,
    );
    await check(
      denied,
      '/admin/media?site=biddinghand',
      credential,
      'POST',
      image,
    );
    await check(denied, '/admin/media', credential, 'POST', image);
    await check(denied, '/api/v1/posts?site=pontok', credential);
  }
  const { site, slug, ...radar } = JSON.parse(
    await readFile(new URL('../../docs/exemplos/radar.json', import.meta.url)),
  );
  const note = '/admin/posts/' + site + '/' + slug;
  for (const action of ['validate', 'preview'])
    await check(200, note + '/' + action, read, 'POST', radar);
  await check(404, note, read);
  await check(denied, note + '/editorial', read, 'PUT', radar);
  await check(denied, note + '/revision', read, 'POST', radar);
  await check(denied, article, read, 'PUT', markdown);
  await check(denied, article + '/publish', read, 'POST');
  await check(denied, article + '/unpublish', read, 'POST');
  await check(denied, media, read, 'POST', image);
  await check(201, media, write, 'POST', image);
  const active = (await list()).get(reader.id);
  assert.equal(active.status, 'active');
  assert.ok(Date.parse(active.activatedAt) && Date.parse(active.lastUsedAt));
  const canceled = await issue('write', 365);
  await revoke(canceled.id);
  await check(404, canceled.guide);
  await check(unavailable, canceled.activate, canceled.secret, 'POST');
  const activeRevoked = await issue('write', 90);
  const revokedToken = await redeem(activeRevoked);
  await revoke(activeRevoked.id);
  await check(denied, drafts, revokedToken);
  await check(denied, '/mcp', revokedToken, 'POST', rpc, accept);
  await check(200, drafts, automation);
  const unused = await issue('read', 365);
  await checkDisk();

  await start(31);
  const connections = await list();
  assert.equal(connections.get(reader.id).status, 'active');
  assert.equal(connections.get(reader.id).lastUsedAt, active.lastUsedAt);
  assert.equal(connections.get(writer.id).status, 'expired');
  assert.equal(connections.get(activeRevoked.id).status, 'revoked');
  assert.equal(connections.get(unused.id).status, 'expired');
  await check(404, unused.guide);
  await check(unavailable, unused.activate, unused.secret, 'POST');
  await check(denied, drafts, write);
  await check(denied, drafts, revokedToken);
  await check(200, drafts, read);
  await check(200, article, automation, 'PUT', markdown);
  await revoke(reader.id);
  await check(denied, drafts, read);
  await checkDisk();
});
