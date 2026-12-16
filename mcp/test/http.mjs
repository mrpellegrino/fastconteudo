import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const sharp = createRequire(
  new URL('../../backend/package.json', import.meta.url),
)('sharp');

async function backend(t) {
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-http-'));
  const port = 40000 + Math.floor(Math.random() * 8000);
  const base = 'http://127.0.0.1:' + port + '/';
  const password = randomBytes(32).toString('hex');
  const child = spawn(process.execPath, ['dist/main.js'], {
    cwd: new URL('../../backend/', import.meta.url),
    env: {
      ...process.env,
      ADMIN_USERNAME: 'admin',
      ADMIN_PASSWORD: password,
      DATA_DIR: directory,
      HOST: '127.0.0.1',
      PORT: String(port),
    },
    stdio: 'ignore',
  });
  t.after(async () => {
    if (child.exitCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
    await rm(directory, { recursive: true, force: true });
  });
  for (let i = 0; i < 400; i++) {
    if (child.exitCode !== null)
      throw Error('A API encerrou durante a inicialização.');
    if (
      await fetch(base + 'health').then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await delay(100);
  }
  const login = await request(base + 'admin/login', null, 'POST', {
    username: 'admin',
    password,
  });
  assert.equal(login.status, 200);
  return { base, admin: (await login.json()).token };
}

function request(url, token, method = 'GET', body) {
  return fetch(url, {
    method,
    redirect: 'error',
    headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function connect(t, base, admin, site, access) {
  const path = base + 'admin/sites/' + site + '/connections';
  const created = await request(path, admin, 'POST', {
    name: 'Teste ' + site,
    access,
    days: 30,
  });
  assert.equal(created.status, 201);
  const { connection, setupPath } = await created.json();
  assert.equal(connection.status, 'pending');
  const setup = new URL(setupPath, base);
  const code = setup.hash.slice(1);
  setup.hash = '';
  assert.ok(code.startsWith('fc_setup_'));
  const guide = await fetch(setup);
  assert.equal(guide.status, 200);
  const text = await guide.text();
  assert.ok(text.includes(site) && !text.includes(code));
  // A IA só precisa das duas rotas exatas presentes no guia.
  const activation = new URL(text.match(/^ +ATIVACAO=(\S+)$/m)[1], setup);
  const endpoint = new URL(text.match(/^ +MCP=(\S+)$/m)[1], setup);
  assert.equal(
    activation.href,
    base + 'mcp/agent/' + connection.id + '/activate',
  );
  assert.equal(endpoint.href, base + 'mcp');
  const activated = await request(activation, code, 'POST');
  assert.equal(activated.status, 200);
  const data = await activated.json();
  assert.equal(data.site, site);
  assert.equal(data.access, access);
  assert.ok(data.token);
  assert.equal((await request(activation, code, 'POST')).status, 401);
  assert.equal((await fetch(setup)).status, 404);
  const client = new Client({ name: 'teste-http', version: '1.0.0' });
  t.after(() => client.close());
  const transport = new StreamableHTTPClientTransport(endpoint, {
    requestInit: {
      headers: { Authorization: 'Bearer ' + data.token },
      redirect: 'error',
    },
  });
  await client.connect(transport);
  assert.equal(client.getServerVersion().version, '0.4.0');
  assert.ok(client.getInstructions().includes(site));
  assert.ok(client.getInstructions().includes(access));
  assert.equal(transport.sessionId, undefined);
  const tools = (await client.listTools()).tools;
  const invoke = (name, args = {}) =>
    client.callTool({ name, arguments: args });
  const read = async (name, args) => {
    const response = await invoke(name, args);
    assert.ok(!response.isError, name + ' deveria funcionar');
    return JSON.parse(response.content[0].text);
  };
  const config = await read('get_site_config');
  assert.equal(config.access, access);
  assert.equal(config.site, site);
  const revoke = () =>
    request(path + '/' + connection.id + '/revoke', admin, 'POST');
  return { tools, invoke, read, client, config, revoke, token: data.token };
}

test('MCP Streamable HTTP com instrução descartável, isolamento por site, leitura e edição', async (t) => {
  const { base, admin } = await backend(t);
  const [reader, writer] = await Promise.all([
    connect(t, base, admin, 'pontok', 'read'),
    connect(t, base + 'fastconteudo/', admin, 'biddinghand', 'write'),
  ]);
  assert.equal(reader.tools.length, 9);
  assert.ok(reader.tools.every((tool) => tool.annotations.readOnlyHint));
  assert.equal(writer.tools.length, 15);
  const onlyWriter = writer.tools.filter(
    (tool) => !reader.tools.some((other) => other.name === tool.name),
  );
  assert.deepEqual(onlyWriter.map((t) => t.name).sort(), [
    'publish_post',
    'publish_revision',
    'save_editorial_post',
    'save_post',
    'unpublish_post',
    'upload_image',
  ]);
  assert.ok(
    (await reader.invoke('get_site_config', { site: 'biddinghand' })).isError,
  );
  assert.ok((await writer.invoke('list_posts', { site: 'pontok' })).isError);
  const note = await reader.read('get_post_template', {
    format: 'pontok-radar-v1',
  });
  assert.equal(note.saveTool, undefined);
  const guide = await reader.read('get_editorial_guidelines');
  assert.doesNotMatch(
    JSON.stringify([guide, reader.config]),
    /upload_image|save_post|publish_revision/,
  );
  const radar = note.template;
  radar.document.url = 'https://www.gov.br/trabalho-e-emprego/pt-br';
  assert.equal((await reader.read('validate_post', radar)).canPublish, true);
  assert.equal(
    (await reader.read('preview_post', radar)).currentStatus,
    'absent',
  );
  assert.ok((await reader.invoke('save_editorial_post', radar)).isError);
  assert.ok((await reader.invoke('upload_image', { base64: 'YWJj' })).isError);
  assert.equal(
    (
      await request(
        base + 'admin/posts/pontok/' + radar.slug + '/editorial',
        reader.token,
        'PUT',
        {},
      )
    ).status,
    403,
  );
  assert.equal(
    (await request(base + 'admin/posts?site=pontok', writer.token)).status,
    401,
  );

  const article = await writer.read('get_post_template');
  assert.equal(article.saveTool, 'save_editorial_post');
  assert.match(article.instructions.join(' '), /base64/);
  assert.doesNotMatch(article.instructions.join(' '), /filename/);
  const uploadTool = writer.tools.find((t) => t.name === 'upload_image');
  assert.equal(uploadTool.inputSchema.properties.filename, undefined);
  const webp = await sharp({
    create: { width: 832, height: 468, channels: 3, background: 'blue' },
  })
    .webp()
    .toBuffer();
  const base64 = webp.toString('base64');
  assert.ok(
    (await writer.invoke('upload_image', { filename: 'capa.webp' })).isError,
  );
  assert.ok(
    (await writer.invoke('upload_image', { filename: 'capa.webp', base64 }))
      .isError,
  );
  const cover = await writer.read('upload_image', { base64 });
  assert.equal(cover.width, 832);
  assert.equal(cover.height, 468);
  assert.deepEqual(
    Buffer.from(await (await fetch(new URL(cover.url, base))).arrayBuffer()),
    webp,
  );
  const payload = article.template;
  Object.assign(payload.media.cover, cover);
  const validated = await writer.read('validate_post', payload);
  assert.equal(validated.canPublish, false);
  const draft = await writer.read('save_editorial_post', {
    ...payload,
    expectedVersion: 'new',
  });
  assert.equal(draft.status, 'draft');
  const { slug } = draft;
  const blocked = await writer.invoke('publish_post', {
    slug,
    expectedVersion: draft.updatedAt,
  });
  assert.equal(blocked.isError, true);
  assert.equal(blocked.structuredContent.statusCode, 422);
  assert.deepEqual(blocked.structuredContent.quality, validated.quality);
  const [pk, bh] = await Promise.all([
    reader.read('list_posts'),
    writer.read('list_posts'),
  ]);
  assert.equal(pk.meta.total, 0);
  assert.equal(bh.meta.total, 1);
  assert.equal((await writer.read('get_post', { slug })).status, 'draft');
  assert.equal((await writer.revoke()).status, 200);
  await assert.rejects(writer.client.listTools(), (e) => e.code === 401);
  assert.equal((await reader.read('get_site_config')).site, 'pontok');
});
