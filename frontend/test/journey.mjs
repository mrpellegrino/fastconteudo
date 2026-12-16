import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withPanel } from './panel-session.mjs';
import { checkSiteManagement } from './site-management.mjs';
import { checkClientSetup } from './connect-client.mjs';

async function seedEditorial(page, base, token) {
  async function send(path, method, body) {
    const response = await fetch(base + '/admin/' + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    assert.ok(
      response.ok,
      `${path} devolveu ${response.status} · ${JSON.stringify(result)}`,
    );
    return result;
  }

  async function image(width, height, alt, site = 'biddinghand') {
    const base64 = await page.evaluate(
      ([w, h]) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const context = canvas.getContext('2d');
        context.fillStyle = '#135438';
        context.fillRect(0, 0, w, h);
        return canvas.toDataURL('image/webp').split(',')[1];
      },
      [width, height],
    );
    const { url } = await send('media?site=' + site, 'POST', { base64 });
    return { url, width, height, alt, decorative: !alt };
  }

  const cover = {
    ...(await image(832, 468, 'Capa de teste')),
    caption: 'Legenda da capa',
    credit: 'Arquivo de teste',
  };
  const thumbnail = await image(416, 234, 'Miniatura de teste');
  const inline = {
    ...(await image(304, 171, 'Detalhe do desenho')),
    caption: 'Confirmação do acabamento.',
    credit: 'Equipe da loja',
  };
  await send('posts/biddinghand/guia-teste/editorial', 'PUT', {
    format: 'biddinghand-v1',
    document: {
      slug: 'guia-teste',
      title: 'Como organizar pedidos?',
      summary: 'Guia de teste',
      introduction: 'Uma situação de compra.',
      category: 'Atendimento',
      topic: 'atendimento',
      publishedAt: '2026-01-02',
      sections: [
        {
          title: 'Qual é o prazo?',
          paragraphs: ['Converse com o cliente.'],
          items: ['Conferir o desenho.'],
          table: [
            ['Pedido', 'Detalhe', 'Data'],
            ['Armário', 'Portas', 'Terça-feira'],
          ],
          dialogue: [
            ['Cliente', 'Quando chega?'],
            ['Vendedora', 'Na terça.'],
          ],
          example: 'Confirmo até amanhã.',
          source: {
            label: 'Fonte de teste',
            url: 'https://example.org/artigo',
          },
          blocks: [
            { type: 'heading', text: 'Desenho aprovado' },
            { type: 'paragraph', text: 'Referência do pedido <strong>45</strong>.' },
            { type: 'image', image: inline },
            { type: 'quote', text: 'Prefiro as portas de correr.', author: 'Célia',
              source: { label: 'Entrevista', url: 'https://example.org/entrevista' } },
          ],
        },
        {
          title: 'Combine a entrega',
          blocks: [
            { type: 'dialogue', lines: [['Loja', 'Podemos ir às 9h?'], ['Célia', 'Pode ser!']] },
            { type: 'faq', items: [{ question: 'Como remarcar?', answer: 'Ligue para a equipe.' }] },
            { type: 'cta', label: 'Escolher horário', url: 'https://example.org/entrega' },
          ],
        },
      ],
      help: {
        obstacle: 'Dados dispersos.',
        solution: 'Organizar as informações.',
        goal: 'conferir meu processo',
      },
    },
    media: { cover, thumbnail },
  });
  await send('posts/pontok/controle-teste/editorial', 'PUT', {
    format: 'pontok-v1',
    document: {
      slug: 'controle-teste',
      title: 'Como conferir um relatório?',
      summary: 'Aprenda a consultar o relatório.',
      kind: 'Guia',
      scope: 'Produto',
      place: 'PontoK',
      category: 'Relatórios',
      date: '2026-01-01',
      published: '2026-01-02',
      reviewed: '2026-01-03',
      cover: 'relatorio',
      seo: {
        query: 'Como conferir o relatório?',
        intent: 'aplicar',
        feature: 'relatorios',
        related: ['guia-um', 'guia-dois'],
      },
      intro: 'Compare os períodos.',
      sections: [
        {
          title: 'Qual mês escolher?',
          paragraphs: ['Use o mês anterior.'],
          blocks: [
            { type: 'callout', tone: 'warning', title: 'Período de análise', text: 'Confira o ano.' },
            { type: 'table', caption: 'Períodos disponíveis', headers: ['Mês', 'Ano', 'Relatório'],
              rows: [['Dezembro', '2025', 'Final'], ['Janeiro', '2026', 'Parcial']] },
            { type: 'list', ordered: true, items: ['Escolha o período.', 'Confirme o filtro.'] },
            { type: 'callout', tone: 'tip', title: 'Para repetir a consulta', text: 'Salve o filtro.' },
            { type: 'callout', tone: 'info', title: 'Competência', text: 'Os dados são mensais.' },
          ],
        },
      ],
      example: 'Relatório de janeiro.',
      checklist: ['Conferir o total.'],
      solution: 'Consulte os dados no PontoK.',
      sources: [{ label: 'Suporte', url: 'https://pontok.app.br/suporte' }],
    },
    media: { cover: await image(1200, 800, '', 'pontok') },
  });
  await send('posts/pontok/radar-teste/editorial', 'PUT', {
    format: 'pontok-radar-v1',
    document: {
      title: 'Um alerta do Radar',
      summary: 'A equipe de atendimento simulou uma troca de turno e anotou como cada pessoa confere os registros do dia. As dúvidas mais frequentes apareceram ao comparar os horários planejados com os horários efetivos. A entrevista detalha como os supervisores revisam as diferenças e que informações ajudam os colegas a acompanhar a rotina.',
      date: '2026-01-02',
      feature: 'ponto',
      outlet: 'Portal de teste',
      author: 'Redação do portal',
      url: 'https://www.pontok.app.br/blog/',
      quote: 'Trecho da entrevista',
      speaker: 'Entrevistada',
      solution: 'Confira os registros no PontoK.',
    },
  });
  return { cover, thumbnail, inline };
}

async function checkWidths(page) {
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `Sem overflow em ${width}px`,
    );
  }
}

async function checkQuality(page, preview, post, canPublish) {
  const [response] = await Promise.all([
    page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith(`/${post.site}/${post.slug}/validate`)),
    preview.getByRole('button', { name: 'Verificar qualidade' }).click(),
  ]);
  assert.deepEqual(response.request().postDataJSON(), post.editorial);
  assert.equal(response.status(), 200);
  const { quality } = await response.json();
  assert.equal(quality.canPublish, canPublish, JSON.stringify(quality.issues));
  const report = preview.getByRole('status', { name: 'Qualidade editorial' });
  await report.waitFor();
  assert.ok((await report.innerText()).includes(quality.metrics.words + ' palavras'));
  const severity = canPublish ? 'warning' : 'error';
  const issues = quality.issues.filter(item => item.severity === severity);
  assert.ok(issues.length > 0);
  assert.equal(await report.getByText(canPublish ? 'Aviso' : 'Erro', { exact: true }).count(), issues.length);
  assert.ok((await report.innerText()).includes(issues[0].fix));
  if (canPublish) {
    assert.equal(await report.getByText('Erro', { exact: true }).count(), 0);
    await report.getByText('Sem impedimentos para publicar').waitFor();
  } else {
    await report.getByText('Corrija antes de publicar').waitFor();
    await report.getByText(/document\.sections\[0\]\.blocks\[2\]\.image/).first().waitFor();
  }
  await checkWidths(page);
}

async function checkEditorial(page, base, token) {
  const { cover, thumbnail, inline } = await seedEditorial(page, base, token);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const preview = page.getByRole('article', { name: 'Prévia editorial' });
  const card = (title) => page.locator('.post-card').filter({ hasText: title });
  async function open(title) {
    const [response] = await Promise.all([
      page.waitForResponse(r => r.request().method() === 'GET' && r.url().includes('/admin/posts/')),
      card(title).getByRole('button', { name: 'Ver prévia' }).click(),
    ]);
    await preview.getByRole('heading', { name: title }).waitFor();
    assert.equal(await preview.getByRole('status', { name: 'Qualidade editorial' }).count(), 0);
    assert.equal(await button('Salvar rascunho').count(), 0);
    assert.equal(await button('Aguarde…').count(), 0);
    return response.json();
  }

  await button('BiddingHand').click();
  const commercialCard = card('Como organizar pedidos?');
  const thumb = commercialCard.getByRole('img', { name: thumbnail.alt });
  await thumb.waitFor();
  assert.equal(
    await thumb.evaluate((image) => image.src),
    base + thumbnail.url,
  );
  assert.equal(await commercialCard.locator('time').innerText(), '02/01/2026');
  assert.match(await commercialCard.innerText(), /1 min de leitura/);
  await button('BiddingHand').click();
  assert.equal(
    await commercialCard.count(),
    1,
    'Clicar na aba ativa preserva os cards',
  );
  const shortGuide = await open('Como organizar pedidos?');
  const illustration = preview.getByRole('img', { name: cover.alt });
  assert.equal(
    await illustration.evaluate((image) => image.src),
    base + cover.url,
  );
  await illustration.evaluate((image) => image.decode());
  assert.equal(
    await illustration.evaluate((image) => image.naturalWidth),
    cover.width,
  );
  assert.match(
    await preview.innerText(),
    /Legenda da capa[\s\S]*Arquivo de teste/,
  );
  assert.equal(await preview.getByText('Exemplo de conversa').count(), 2);
  await preview.getByText('Confirmo até amanhã.').waitFor();
  assert.equal(
    await preview.getByRole('cell', { name: 'Terça-feira' }).count(),
    1,
  );
  assert.match(await preview.innerText(), /Vendedora\s+Na terça\./);
  const internalImage = preview.getByRole('img', { name: inline.alt });
  assert.equal(await internalImage.getAttribute('src'), base + inline.url);
  await internalImage.evaluate(image => image.decode());
  assert.match(
    await preview.innerText(),
    /Confirmo até amanhã\.[\s\S]*Desenho aprovado[\s\S]*<strong>45<\/strong>[\s\S]*Confirmação do acabamento\.[\s\S]*Equipe da loja[\s\S]*Célia[\s\S]*Combine a entrega[\s\S]*Podemos ir às 9h\?/,
  );
  assert.equal(await preview.getByRole('link', { name: 'Entrevista' }).getAttribute('href'), 'https://example.org/entrevista');
  assert.equal(await preview.getByRole('link', { name: 'Escolher horário' }).getAttribute('href'), 'https://example.org/entrega');
  assert.ok(await preview.getByText('Ligue para a equipe.').isHidden());
  await preview.getByText('Como remarcar?').click();
  assert.ok(await preview.getByText('Ligue para a equipe.').isVisible());
  assert.match(await preview.innerText(), /quero conferir meu processo/);
  assert.equal(
    await preview
      .getByRole('link', { name: 'Calcular perdas' })
      .getAttribute('href'),
    'https://biddinghand.com.br/#calculadora',
  );
  await checkQuality(page, preview, shortGuide, false);
  await button('Novo post').click();
  await page.getByLabel('Slug', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Slug', { exact: true }).inputValue(), '');
  assert.ok(await button('Salvar rascunho').isEnabled());

  const draft = page.getByLabel('Título', { exact: true });
  await draft.fill('Outra ideia em andamento');
  const [rejected] = await Promise.all([
    page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/guia-teste/publish')),
    commercialCard.getByRole('button', { name: 'Publicar', exact: true }).click(),
  ]);
  assert.equal(rejected.status(), 422);
  const { quality } = await rejected.json();
  const report = commercialCard.getByRole('alert', { name: 'Qualidade editorial' });
  await report.getByText('Publicação bloqueada. O rascunho foi mantido.').waitFor();
  assert.ok((await report.innerText()).includes(quality.issues[0].fix));
  assert.equal(await draft.inputValue(), 'Outra ideia em andamento');
  await commercialCard.getByText('Rascunho', { exact: true }).waitFor();
  await checkWidths(page);

  await button('PontoK').click();
  await open('Como conferir um relatório?');
  assert.equal(await preview.locator('img').first().getAttribute('alt'), '');
  const table = preview.getByRole('table', { name: 'Períodos disponíveis' });
  assert.equal(await table.getByRole('columnheader').count(), 3);
  assert.equal(await table.getByRole('rowheader').count(), 2);
  assert.equal(await table.getByRole('cell', { name: 'Parcial' }).count(), 1);
  assert.equal(await preview.locator('ol li').count(), 2);
  assert.match(
    await preview.innerText(),
    /Use o mês anterior\.[\s\S]*Atenção[\s\S]*Confira o ano\.[\s\S]*Dezembro[\s\S]*Confirme o filtro\.[\s\S]*Dica[\s\S]*Informação[\s\S]*Um exemplo na prática/i,
  );
  await checkWidths(page);
  assert.ok(await table.evaluate(element => element.parentElement.scrollWidth > element.parentElement.clientWidth));
  assert.match(
    await preview.innerText(),
    /02\/01\/2026 · Revisado em 03\/01\/2026/,
  );
  assert.match(
    await preview.innerText(),
    /Qual mês escolher\?[\s\S]*Relatório de janeiro\.[\s\S]*Conferir o total\./,
  );
  assert.equal(
    await preview.getByRole('link', { name: 'Suporte' }).getAttribute('href'),
    'https://pontok.app.br/suporte',
  );
  assert.equal(
    await preview
      .getByRole('link', { name: 'Relatórios de ponto no PontoK' })
      .count(),
    1,
  );
  const radar = await open('Um alerta do Radar');
  assert.match(
    await preview.innerText(),
    /Trecho da entrevista[\s\S]*Entrevistada/,
  );
  assert.equal(
    await preview
      .getByRole('link', { name: 'Ler original · Redação do portal' })
      .getAttribute('href'),
    'https://www.pontok.app.br/blog/',
  );
  assert.equal(
    await preview.locator('img').count(),
    0,
    'Radar sem imagem não herda capa da matéria anterior',
  );
  await checkQuality(page, preview, radar, true);
  const radarCard = card('Um alerta do Radar');
  await radarCard.getByRole('button', { name: 'Publicar', exact: true }).click();
  await page.getByText('Post publicado e disponível na API.', { exact: true }).waitFor();
  await radarCard.getByRole('button', { name: 'Retirar do ar' }).click();
  await page.getByText('Post retirado da API de leitura.', { exact: true }).waitFor();
  await button('Novo post').click();
}

async function checkDraftRecovery(page, base, token, login) {
  const button = name => page.getByRole('button', { name, exact: true });
  const field = name => page.getByLabel(name, { exact: true });
  const content = page.locator('textarea.markdown');
  await button('BiddingHand').click();
  await field('Slug').fill('texto-em-edicao');
  await field('Título').fill('Recuperar edição');
  await content.fill('Texto antes de salvar');
  const attempts = [];
  const track = request => {
    if (request.method() === 'PUT') attempts.push(request.url());
  };
  page.on('request', track);
  const expired = await fetch(base + '/admin/logout', {
    method: 'POST', headers: { Authorization: 'Bearer ' + token },
  });
  assert.equal(expired.status, 204);
  await button('Salvar rascunho').click();
  await page.getByText(/Para recuperar o texto/).waitFor();
  assert.ok(await page.evaluate(() => !localStorage.length && !sessionStorage.length));
  await login();
  await page.getByText('Texto recuperado em BiddingHand. Revise antes de salvar.').waitFor();
  assert.equal(await button('BiddingHand').getAttribute('aria-pressed'), 'true');
  assert.equal(await field('Slug').inputValue(), 'texto-em-edicao');
  assert.equal(await field('Título').inputValue(), 'Recuperar edição');
  assert.equal(await content.inputValue(), 'Texto antes de salvar');
  assert.deepEqual(attempts, [base + '/admin/posts/biddinghand/texto-em-edicao']);
  page.off('request', track);
  await button('Sair').click();
  await login();
  assert.equal(await button('PontoK').getAttribute('aria-pressed'), 'true');
  assert.equal(await content.inputValue(), '');
  await button('BiddingHand').click();
  assert.equal(await content.inputValue(), '');
}

async function checkMountedPanel(page, base, login) {
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
  const mount = base + '/fastconteudo';
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto(mount);
  assert.equal(page.url(), mount + '/');
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex, nofollow');
  assert.match(await page.locator('link[rel="icon"]').getAttribute('href'), /^data:image\//);
  const outside = () => requests.filter(url => url !== mount && !url.startsWith(mount + '/'));
  assert.deepEqual(outside(), [], 'O build precisa carregar os recursos dentro do prefixo');
  await page.getByText('● Serviço disponível', { exact: true }).waitFor();
  assert.equal(await page.locator('a.brand').evaluate(link => link.href), mount + '/');
  await login();
  await page.getByRole('button', { name: 'Gerenciar sites' }).click();
  assert.equal(await page.getByRole('dialog').getByLabel('URL do FastConteúdo', { exact: true }).inputValue(), mount + '/');
  assert.equal(await page.getByRole('dialog').getByLabel('URL dos posts', { exact: true }).inputValue(), mount + '/api/v1/posts');
  await page.getByRole('button', { name: 'Fechar', exact: true }).click();
  await checkClientSetup(page, mount, checkWidths);
  await page.getByRole('button', { name: 'BiddingHand' }).click();
  const card = page.locator('.post-card').filter({ hasText: 'Como organizar pedidos?' });
  await card.getByRole('img', { name: 'Miniatura de teste' }).evaluate(image => image.decode());
  await card.getByRole('button', { name: 'Ver prévia' }).click();
  await page.getByRole('img', { name: 'Capa de teste' }).evaluate(image => image.decode());
  await page.getByRole('img', { name: 'Detalhe do desenho' }).evaluate(image => image.decode());
  await card.getByRole('button', { name: 'Publicar', exact: true }).click();
  await card.getByRole('alert', { name: 'Qualidade editorial' }).waitFor();
  await page.getByRole('button', { name: 'PontoK', exact: true }).click();
  const radar = page.locator('.post-card').filter({ hasText: 'Um alerta do Radar' });
  await radar.getByRole('button', { name: 'Publicar', exact: true }).click();
  await page.getByText('Post publicado e disponível na API.', { exact: true }).waitFor();
  assert.ok(requests.some(url => url.startsWith(mount + '/admin/posts?')));
  assert.ok(requests.some(url => url.startsWith(mount + '/media/')));
  assert.deepEqual(outside(), [], 'Nenhuma chamada deve sair do caminho e origem do painel');
}

test('Painel: saúde, publicação, prévia de três formatos e responsividade', async () => {
  await withPanel(async ({ page, base, token, login }) => {
    await page
      .getByRole('heading', { name: 'O próximo post começa aqui' })
      .waitFor();
    const authorization = await checkSiteManagement(page, base, checkWidths);
    const url = base + '/api/v1/posts/pontok/teste-no-painel';
    const read = () => fetch(url, { headers: { Authorization: authorization } });
    assert.equal((await fetch(url)).status, 401);
    await page.getByLabel('Slug', { exact: true }).fill('teste-no-painel');
    await page.getByLabel('Título', { exact: true }).fill('Criado no painel');
    await page.getByLabel('Resumo', { exact: true }).fill('Resumo de teste');
    await page
      .getByLabel('Conteúdo', { exact: true })
      .fill('## Artigo de teste\nConteúdo persistido.');
    await page
      .getByRole('button', { name: 'Salvar rascunho', exact: true })
      .click();
    await page
      .getByText('Rascunho salvo. Publique quando estiver pronto.', {
        exact: true,
      })
      .waitFor();
    assert.equal((await read()).status, 404);
    await page.getByRole('button', { name: 'Publicar', exact: true }).click();
    await page
      .getByText('Post publicado e disponível na API.', { exact: true })
      .waitFor();
    assert.equal((await read()).status, 200);
    await page
      .getByRole('button', { name: 'Retirar do ar', exact: true })
      .click();
    await page
      .getByText('Post retirado da API de leitura.', { exact: true })
      .waitFor();
    assert.equal((await read()).status, 404);
    await checkWidths(page);
    await checkEditorial(page, base, token);
    await checkDraftRecovery(page, base, token, login);
    if (process.env.FASTCONTEUDO_TEST_SAME_ORIGIN === '1') {
      await checkMountedPanel(page, base, login);
    }
  });
});

if (process.env.FASTCONTEUDO_TEST_SAME_ORIGIN !== '1') {
  test('Conectar a IA por instrução na API local', async () => {
    await withPanel(({ page, base }) => checkClientSetup(page, base, checkWidths));
  });
}
