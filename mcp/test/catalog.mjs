import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { EditorialSchemaUseCase } from '../../backend/dist/modules/posts/application/use-cases/editorial-schema.usecase.js';
import { editorialSchema } from '../../backend/dist/modules/posts/presentation/dtos/editorial.dto.js';
import { registerCatalog } from '../src/catalog.mjs';

async function catalog(t, fixedSite) {
  const info = { name: 'fastconteudo-catalog-test', version: '1.0.0' };
  const server = new McpServer(info);
  const client = new Client(info);
  const endpoint = new EditorialSchemaUseCase();
  const calls = [];
  const site = fixedSite ? z.literal(fixedSite).default(fixedSite) : z.string();
  registerCatalog(server, {
    site,
    async call(path, method = 'GET') {
      calls.push(path);
      assert.equal(method, 'GET');
      if (path.includes('privado'))
        return { isError: true, content: [{ type: 'text', text: 'HTTP 401' }] };
      const match = path.match(/^\/admin\/posts\/([^/]+)\/schema\/([^/]+)$/);
      const data = match
        ? await endpoint.execute({ site: match[1], format: match[2] })
        : { data: [{ title: 'Título de rascunho confidencial' }] };
      return { content: [{ type: 'text', text: JSON.stringify(data) }] };
    },
  });
  const [left, right] = InMemoryTransport.createLinkedPair();
  await server.connect(left);
  await client.connect(right);
  t.after(async () => {
    await client.close();
    await server.close();
  });
  const run = (name, args = {}) => client.callTool({ name, arguments: args });
  const read = async (name, args) => {
    const reply = await run(name, args);
    const text = reply.content[0].text;
    assert.ok(!reply.isError, text);
    assert.doesNotMatch(text, /rascunho confidencial/);
    return JSON.parse(text);
  };
  return { client, read, run, calls };
}

test('Catálogo MCP autoriza cada leitura e respeita o site fixo', async (t) => {
  const { client, run, calls } = await catalog(t);
  const { tools } = await client.listTools();
  assert.equal(tools.length, 5);
  for (const tool of tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    const args = { site: 'privado' };
    if (tool.name !== 'get_site_config') args.format = 'pontok-v1';
    if (tool.name === 'get_block_schema') args.type = 'table';
    const reply = await run(tool.name, args);
    assert.ok(reply.isError);
    assert.equal(reply.content[0].text, 'HTTP 401');
  }
  assert.equal(calls.length, tools.length);
  const fixed = await catalog(t, 'biddinghand');
  const config = await fixed.read('get_site_config');
  assert.equal(config.site, 'biddinghand');
  assert.deepEqual(config.formats, ['biddinghand-v1']);
  assert.ok((await fixed.run('get_site_config', { site: 'pontok' })).isError);
  assert.equal(fixed.calls.length, 1);
  assert.ok(
    (await fixed.run('get_post_template', { format: 'pontok-v1' })).isError,
  );
  assert.ok(
    (await fixed.run('get_post_template', { format: 'markdown' })).isError,
  );
});

test('Guia e modelo informam as regras vigentes da API para cada formato editorial', async (t) => {
  const endpoint = new EditorialSchemaUseCase();
  const { read, calls } = await catalog(t);
  for (const args of [
    { site: 'pontok', format: 'pontok-v1' },
    { site: 'pontok', format: 'pontok-radar-v1' },
    { site: 'biddinghand', format: 'biddinghand-v1' },
  ]) {
    const { qualityRules } = await endpoint.execute(args);
    assert.ok(qualityRules && Object.keys(qualityRules).length);
    const guide = await read('get_editorial_guidelines', args);
    const model = await read('get_post_template', args);
    assert.deepEqual(guide.qualityRules, qualityRules);
    assert.deepEqual(model.qualityRules, qualityRules);
    assert.match(model.instructions.join(' '), /abreviado/);
    const flow = guide.workflow.join(' ');
    for (const step of ['quality.issues', 'fix', 'canPublish', 'HTTP 422'])
      assert.ok(flow.includes(step), step);
    assert.deepEqual(
      calls.slice(-2),
      Array(2).fill('/admin/posts/' + args.site + '/schema/' + args.format),
    );
  }
});

test('Os modelos e os dez exemplos de bloco passam pelo esquema real dos artigos', async (t) => {
  const { read } = await catalog(t);
  const imageUrl = '/media/' + 'a'.repeat(64) + '.webp';
  for (const site of ['pontok', 'biddinghand']) {
    const config = await read('get_site_config', { site });
    assert.equal(config.defaultFormat, site + '-v1');
    const guide = await read('get_editorial_guidelines', { site });
    assert.ok(guide.guidelines.length);
    assert.match(guide.workflow.join(' '), /publish_revision/);
    assert.match(guide.workflow.join(' '), /expectedVersion/);
    const { template, schema } = await read('get_post_template', { site });
    assert.equal(template.site, site);
    assert.equal(template.slug, template.document.slug);
    assert.equal(schema.properties.format.const, template.format);
    template.media.cover.url = imageUrl;
    const { document, media, format } = template;
    editorialSchema.parse({ document, media, format });
    const list = await read('get_available_blocks', { site });
    assert.equal(list.path, 'document.sections[].blocks[]');
    assert.equal(list.blocks.length, 10);
    const section = document.sections[0];
    section.blocks = [];
    for (const { type, purpose } of list.blocks) {
      assert.ok(purpose);
      const block = await read('get_block_schema', { site, type });
      assert.equal(block.schema.properties.type.const, type);
      assert.equal(block.example.type, type);
      if (type === 'image') block.example.image.url = imageUrl;
      section.blocks.push(block.example);
    }
    editorialSchema.parse({ document, media, format });
  }
});

test('Radar e Markdown orientam sem sugerir blocos incompatíveis', async (t) => {
  const { read, run } = await catalog(t);
  const radar = { site: 'pontok', format: 'pontok-radar-v1' };
  const custom = { site: 'meu-blog' };
  for (const args of [radar, custom]) {
    assert.deepEqual((await read('get_available_blocks', args)).blocks, []);
    assert.ok(
      (await run('get_block_schema', { ...args, type: 'callout' })).isError,
    );
  }
  const { document, format } = (await read('get_post_template', radar))
    .template;
  editorialSchema.parse({ document, format });
  const md = await read('get_post_template', custom);
  assert.equal(md.saveTool, 'save_post');
  assert.ok(md.template.content);
  assert.equal(md.qualityRules, undefined);
  assert.doesNotMatch(
    JSON.stringify(await read('get_editorial_guidelines', custom)),
    /preview_post/,
  );
  const article = await read('get_post_template', {
    ...custom,
    format: 'biddinghand-v1',
  });
  assert.equal(article.template.site, custom.site);
});
