import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const sampleImage =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWVQAAAAASUVORK5CYII=";

function clientAuth(pair) {
  return (
    "Basic " +
    Buffer.from(pair.clientId + ":" + pair.clientSecret).toString("base64")
  );
}

test("MCP SDK: credenciais por site, publicação, formatos e imagens", async () => {
  const directory = await mkdtemp(join(tmpdir(), "fastconteudo-mcp-"));
  let token;
  const username = "admin",
    password = randomBytes(32).toString("hex");
  const port = 19000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  const backend = spawn(process.execPath, ["dist/main.js"], {
    cwd: resolve("../backend"),
    env: {
      ...process.env,
      ADMIN_USERNAME: username,
      ADMIN_PASSWORD: password,
      DATA_DIR: directory,
      HOST: "127.0.0.1",
      PORT: String(port),
    },
    stdio: "ignore",
  });
  const clients = [];
  async function connect(credential, fixedSite) {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [resolve("src/server.mjs")],
      env: {
        FASTCONTEUDO_URL: base + "/fastconteudo/",
        FASTCONTEUDO_TOKEN: credential,
        FASTCONTEUDO_IMAGE_DIR: directory,
        ...(fixedSite && { FASTCONTEUDO_SITE: fixedSite }),
      },
    });
    const client = new Client({ name: "fastconteudo-test", version: "1.0.0" });
    clients.push(client);
    await client.connect(transport);
    return client;
  }
  async function manageSite(path, body) {
    const response = await fetch(base + "/admin/sites" + path, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    assert.ok(response.ok, `Gestão de site retornou HTTP ${response.status}`);
    const result = await response.json();
    assert.ok(result.clientSecret && result.site.clientId === result.clientId);
    return result;
  }
  function readPosts(path, credentials) {
    return fetch(base + "/fastconteudo/api/v1/posts" + path, {
      headers: credentials
        ? {
            Authorization:
              typeof credentials === "string"
                ? "Bearer " + credentials
                : clientAuth(credentials),
          }
        : {},
    });
  }
  try {
    let ready = false;
    for (let attempt = 0; attempt < 400; attempt++) {
      try {
        if ((await fetch(`${base}/health`)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await delay(100);
    }
    assert.ok(ready, "API deve iniciar");
    const signIn = await fetch(base + "/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    assert.equal(signIn.status, 200);
    token = (await signIn.json()).token;
    const client = await connect(token);
    const toolNames = (await client.listTools()).tools.map((t) => t.name);
    for (const name of [
      "publish_revision",
      "get_site_config",
      "get_available_blocks",
      "get_block_schema",
      "get_post_template",
      "get_editorial_guidelines",
      "preview_post",
      "validate_post",
      "list_posts",
      "get_post",
      "upload_image",
      "save_editorial_post",
      "save_post",
      "publish_post",
      "unpublish_post",
    ])
      assert.ok(toolNames.includes(name), name);
    const pk = await manageSite("/pontok/rotate", { key: "both" });
    const bh = await manageSite("/biddinghand/rotate", { key: "client" });
    const key = { site: "pontok", slug: "teste-mcp" };
    const saved = await client.callTool({
      name: "save_post",
      arguments: {
        ...key,
        title: "Via MCP",
        excerpt: "Resumo",
        content: "Texto",
      },
    });
    assert.ok(!saved.isError);
    assert.equal((await readPosts("/pontok/teste-mcp", pk)).status, 404);
    const published = await client.callTool({
      name: "publish_post",
      arguments: key,
    });
    assert.ok(!published.isError);
    assert.equal((await readPosts("/pontok/teste-mcp")).status, 401);
    assert.equal((await readPosts("/pontok/teste-mcp", pk)).status, 200);
    assert.ok(
      !(await client.callTool({ name: "get_post", arguments: key })).isError,
    );
    assert.ok(
      !(
        await client.callTool({
          name: "list_posts",
          arguments: { site: "pontok" },
        })
      ).isError,
    );
    assert.ok(
      (
        await client.callTool({
          name: "upload_image",
          arguments: { base64: "bm90LWltYWdl" },
        })
      ).isError,
    );
    assert.ok(
      !(await client.callTool({ name: "unpublish_post", arguments: key }))
        .isError,
    );
    const nativeKey = { site: "biddinghand", slug: "guia-editorial" };
    const image = await client.callTool({
      name: "upload_image",
      arguments: { base64: sampleImage },
    });
    assert.ok(!image.isError);
    const imageUrl = JSON.parse(image.content[0].text).url;
    const filename = "teste-local.png";
    const png = await (await fetch(base + imageUrl)).arrayBuffer();
    await writeFile(join(directory, filename), Buffer.from(png));
    const local = await client.callTool({
      name: "upload_image",
      arguments: { filename },
    });
    assert.deepEqual(JSON.parse(local.content[0].text), {
      url: imageUrl,
      width: 1,
      height: 1,
    });
    for (const args of [
      { filename: "../teste-local.png" },
      { filename: "nao-existe.webp" },
      { filename, base64: "YQ==" },
      {},
    ]) {
      assert.ok(
        (await client.callTool({ name: "upload_image", arguments: args }))
          .isError,
      );
    }
    const native = {
      format: "biddinghand-v1",
      document: {
        slug: nativeKey.slug,
        title: "Guia editorial",
        summary: "Resumo original",
        publishedAt: "2026-12-01",
        topic: "vendas",
        category: "Vendas",
        introduction: "Introdução preservada",
        help: {
          obstacle: "Dificuldade",
          solution: "Ação",
          goal: "conferir minha operação",
          memory: true,
        },
        sections: [
          {
            title: "Uma etapa",
            paragraphs: ["Parágrafo"],
            dialogue: [["Pessoa", "Fala original"]],
            table: [
              ["Coluna", "Valor"],
              ["Um", "Dois"],
            ],
            source: { label: "Fonte", url: "https://example.com/fonte" },
            example: "Exemplo",
            items: ["Uma ação"],
          },
        ],
      },
      media: {
        cover: {
          url: imageUrl,
          width: 1,
          height: 1,
          alt: "",
          decorative: true,
          caption: "Ilustração",
          credit: "Crédito original",
        },
      },
    };
    // Um agente sem acesso ao repositório monta uma matéria usando só o que o MCP informa.
    async function checkAgentJourney() {
      const ai = await connect(pk.secret, "pontok");
      const invoke = async (name, args = {}) => {
        const result = await ai.callTool({ name, arguments: args });
        assert.ok(!result.isError, result.content[0].text);
        return JSON.parse(result.content[0].text);
      };
      async function denied(name, args, pattern) {
        const result = await ai.callTool({ name, arguments: args });
        assert.ok(result.isError, name);
        assert.match(result.content[0].text, pattern);
      }
      const config = await invoke("get_site_config");
      assert.equal(config.defaultFormat, "pontok-v1");
      const { template } = await invoke("get_post_template", {
        format: config.defaultFormat,
      });
      const keywords = (await invoke("get_available_blocks")).blocks;
      assert.equal(keywords.length, 10);
      const blocks = [];
      for (const { type } of keywords) {
        const { example, schema } = await invoke("get_block_schema", { type });
        assert.equal(schema.properties.type.const, type);
        if (type === "image") example.image = { ...native.media.cover };
        blocks.push(example);
      }
      template.media.cover = native.media.cover;
      template.document.sections[0].blocks = blocks;
      const ref = { slug: template.slug };
      const reserved = structuredClone(template);
      reserved.document.slug = reserved.slug = "guias";
      await denied("validate_post", reserved, /Slug reservado/);
      const invalid = structuredClone(template);
      invalid.document.sections[0].blocks
        .find((b) => b.type === "table")
        .rows[0].pop();
      await denied(
        "validate_post",
        invalid,
        /blocks[.][0-9]+[.]rows[.]0.*célula por coluna/,
      );
      const wrongImage = structuredClone(template);
      wrongImage.document.sections[0].blocks.find((b) => b.type === "image")
        .image.width++;
      await denied("preview_post", wrongImage, /blocks[.][0-9]+[.]image/);
      const badLink = structuredClone(template);
      badLink.document.sections[0].blocks.find((b) => b.type === "cta").url =
        "javascript:void(0)";
      await denied("validate_post", badLink, /HTTPS/);
      badLink.document.sections[0].blocks.find((b) => b.type === "cta").url =
        "https://example.org/a\\b";
      await denied("validate_post", badLink, /HTTPS/);
      assert.ok((await invoke("validate_post", template)).valid);
      const prior = await invoke("preview_post", template);
      assert.equal(prior.expectedVersion, "new");
      assert.ok(
        prior.preview.text.includes(
          blocks.find((b) => b.type === "callout").title,
        ),
      );
      assert.deepEqual(
        prior.preview.outline[0].blocks,
        blocks.map((b) => b.type),
      );
      await denied("get_post", ref, /HTTP 404/);
      const draft = await invoke("save_editorial_post", {
        ...template,
        expectedVersion: prior.expectedVersion,
      });
      await denied(
        "save_editorial_post",
        { ...template, expectedVersion: "new" },
        /HTTP 409/,
      );
      await denied(
        "publish_revision",
        { ...template, expectedVersion: draft.updatedAt },
        /HTTP 409/,
      );
      const reread = await invoke("get_post", ref);
      assert.deepEqual(reread.editorial.document, template.document);
      const published = await invoke("publish_post", {
        ...ref,
        expectedVersion: reread.updatedAt,
      });
      await denied(
        "publish_post",
        { ...ref, expectedVersion: reread.updatedAt },
        /HTTP 409/,
      );
      template.document.title = "Versão revisada";
      assert.equal(
        (await invoke("preview_post", template)).currentStatus,
        "published",
      );
      const pathAI = "/pontok/" + ref.slug;
      const readArticle = async () => (await readPosts(pathAI, pk)).json();
      assert.equal((await readArticle()).title, reread.title);
      await denied(
        "publish_revision",
        { ...invalid, expectedVersion: published.updatedAt },
        /HTTP 400/,
      );
      assert.equal((await readArticle()).title, reread.title);
      const corrected = await invoke("publish_revision", {
        ...template,
        expectedVersion: published.updatedAt,
      });
      assert.equal((await readArticle()).title, template.document.title);
      assert.equal(corrected.publishedAt, published.publishedAt);
      await denied(
        "publish_revision",
        { ...template, expectedVersion: published.updatedAt },
        /HTTP 409/,
      );
      await invoke("unpublish_post", {
        ...ref,
        expectedVersion: corrected.updatedAt,
      });
    }
    await checkAgentJourney();
    const nativeSaved = await client.callTool({
      name: "save_editorial_post",
      arguments: { ...nativeKey, ...native },
    });
    assert.ok(!nativeSaved.isError, nativeSaved.content[0].text);
    const nativeRead = await client.callTool({
      name: "get_post",
      arguments: nativeKey,
    });
    assert.deepEqual(JSON.parse(nativeRead.content[0].text).editorial, native);
    assert.ok(
      (
        await client.callTool({
          name: "save_post",
          arguments: {
            ...nativeKey,
            title: "Sem estrutura",
            excerpt: "",
            content: "Reduzido",
          },
        })
      ).isError,
    );
    assert.ok(
      !(await client.callTool({ name: "publish_post", arguments: nativeKey }))
        .isError,
    );
    assert.deepEqual(
      (await (await readPosts("/biddinghand/guia-editorial", bh)).json())
        .editorial,
      native,
    );
    assert.equal((await readPosts("?site=biddinghand")).status, 401);
    const listing = await (await readPosts("?site=biddinghand", bh)).json();
    assert.equal("editorial" in listing.data[0], false);
    assert.equal(listing.data[0].format, native.format);
    assert.deepEqual(listing.data[0].media, native.media);
    const radarKey = { site: "pontok", slug: "radar-nota" };
    const radar = {
      format: "pontok-radar-v1",
      sourceOrder: 0,
      document: {
        title: "Nota",
        summary: "Contexto",
        date: "2026-12-01",
        outlet: "Revista",
        author: "Autora",
        url: "https://example.org/noticia",
        feature: "ponto",
        solution: "Confira os registros no PontoK.",
        quote: "Trecho",
        speaker: "Fonte",
      },
    };
    assert.ok(
      !(
        await client.callTool({
          name: "save_editorial_post",
          arguments: { ...radarKey, ...radar },
        })
      ).isError,
    );
    const radarRead = await client.callTool({
      name: "get_post",
      arguments: radarKey,
    });
    assert.deepEqual(JSON.parse(radarRead.content[0].text).editorial, radar);
    const radarList = await client.callTool({
      name: "list_posts",
      arguments: { site: "pontok", format: "pontok-radar-v1" },
    });
    assert.equal(JSON.parse(radarList.content[0].text).meta.total, 1);

    const site = "meu-blog-42";
    const created = await manageSite("", {
      id: site,
      name: "Meu blog",
      origins: [],
    });
    assert.equal(created.site.id, site);
    assert.ok(
      created.secret &&
        created.site.hasSecret &&
        created.secret !== created.clientSecret,
    );
    const writer = await connect(created.secret);
    const scoped = await connect(token, site);
    for (const caller of [writer, scoped]) {
      for (const [name, args] of [
        ["list_posts", { site: "biddinghand" }],
        ["get_post", nativeKey],
        ["publish_post", key],
        ["upload_image", { site: "pontok", filename }],
      ]) {
        assert.ok(
          (await caller.callTool({ name, arguments: args })).isError,
          name,
        );
      }
    }
    for (const invalid of [
      "",
      "A",
      "dois--hifens",
      "x".repeat(65),
      "../pontok",
    ]) {
      const attempt = await client.callTool({
        name: "list_posts",
        arguments: { site: invalid },
      });
      assert.ok(attempt.isError);
    }
    assert.ok(
      (await writer.callTool({ name: "upload_image", arguments: { filename } }))
        .isError,
    );
    const uploaded = await writer.callTool({
      name: "upload_image",
      arguments: { site, filename },
    });
    assert.ok(!uploaded.isError);
    const cover = JSON.parse(uploaded.content[0].text);
    const picture = await fetch(base + "/fastconteudo" + cover.url);
    assert.equal(picture.status, 200);
    assert.equal(
      Buffer.from(await picture.arrayBuffer()).toString("base64"),
      sampleImage,
    );

    const scopedWriter = await connect(created.secret, site);
    const scopedUpload = await scopedWriter.callTool({
      name: "upload_image",
      arguments: { base64: sampleImage },
    });
    assert.ok(!scopedUpload.isError);
    assert.deepEqual(JSON.parse(scopedUpload.content[0].text), cover);
    const slug = key.slug;
    const draft = await writer.callTool({
      name: "save_post",
      arguments: {
        site,
        slug,
        title: "Outro site",
        excerpt: "Resumo",
        content: "Conteúdo separado",
        coverImage: cover.url,
      },
    });
    assert.ok(!draft.isError);
    const path = `/${site}/${slug}`;
    assert.equal((await readPosts(path, created)).status, 404);
    const reader = await connect(created.clientSecret, site);
    const denied = await reader.callTool({
      name: "publish_post",
      arguments: { slug },
    });
    assert.ok(denied.isError);
    assert.equal((await readPosts(path, created)).status, 404);
    const publish = await scopedWriter.callTool({
      name: "publish_post",
      arguments: { slug },
    });
    assert.ok(!publish.isError);
    for (const route of [path, `?site=${site}`]) {
      assert.equal((await readPosts(route)).status, 401);
      for (const wrongKey of [created.secret, pk]) {
        assert.ok(
          [401, 403].includes((await readPosts(route, wrongKey)).status),
        );
      }
    }
    const post = await (await readPosts(path, created)).json();
    assert.equal(post.content, "Conteúdo separado");
    assert.equal(post.coverImage, cover.url);
    const posts = await (await readPosts(`?site=${site}`, created)).json();
    assert.deepEqual(
      posts.data.map((p) => p.site),
      [site],
    );
    assert.equal((await readPosts("/pontok/teste-mcp", pk)).status, 404);
  } finally {
    await Promise.allSettled(clients.map((client) => client.close()));
    if (backend.exitCode === null) {
      const exit = new Promise((resolve) => backend.once("exit", resolve));
      backend.kill();
      await exit;
    }
    await rm(directory, { recursive: true, force: true });
  }
});
