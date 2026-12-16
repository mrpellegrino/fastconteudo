import assert from 'node:assert/strict';

export async function checkSiteManagement(page, base, checkWidths) {
  const button = name => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const field = name => dialog.getByLabel(name, { exact: true });
  const confirm = async name => {
    await button(name).click();
    await button('Confirmar').click();
  };
  const read = authorization => fetch(base + '/api/v1/posts?site=blog-teste', { headers: { Authorization: authorization } });
  const drafts = key => fetch(base + '/admin/posts?site=blog-teste', { headers: { Authorization: 'Bearer ' + key } });

  // Confere o conteúdo copiado sem tocar na área de transferência do operador.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(text) {
        window.testCopy = text;
      },
    } });
  });
  async function copy(name) {
    await button('Copiar ' + name).click();
    assert.ok(await field(name).evaluate(input => input.value === window.testCopy));
    return field(name).inputValue();
  }
  async function copyPair() {
    const url = await copy('URL do FastConteúdo');
    assert.equal(url, base + '/');
    const clientId = await copy('Client ID');
    const clientSecret = await copy('Client Secret');
    assert.ok(clientId && clientSecret);
    await button('Copiar .env do site').click();
    const copied = await page.evaluate(() => window.testCopy);
    assert.ok(copied === [
      'FASTCONTEUDO_URL=' + url,
      'FASTCONTEUDO_CLIENT_ID=' + clientId,
      'FASTCONTEUDO_CLIENT_SECRET=' + clientSecret,
    ].join('\n'), 'Somente as três variáveis de leitura podem ir para o site.');
    return 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64');
  }
  await button('Gerenciar sites').click();
  assert.equal(await dialog.getByRole('combobox', { name: 'Site' }).inputValue(), 'pontok');
  assert.equal(await copy('URL dos posts'), base + '/api/v1/posts');
  const guide = dialog.getByText('Como orientar a IA pelo MCP');
  const copyGuide = button('Copiar instruções para a IA');
  assert.ok(await copyGuide.isHidden());
  await guide.click();
  await copyGuide.click();
  const instructions = await page.evaluate(() => window.testCopy);
  assert.match(instructions, /site "pontok"/);
  assert.match(instructions, /validate_post.*quality\.issues.*path.*fix.*validate_post.*avisos/);
  assert.match(instructions, /Não publique se canPublish for false/);
  assert.match(instructions, /publish_revision.*expectedVersion.*updatedAt original.*get_post/);
  assert.match(instructions, /get_site_config[\s\S]*get_available_blocks[\s\S]*validate_post[\s\S]*preview_post[\s\S]*save_editorial_post[\s\S]*get_post[\s\S]*publish_post[\s\S]*expectedVersion/);
  await checkWidths(page);
  assert.ok(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth));
  await confirm('Emitir par do site');
  const pontok = await copyPair();
  assert.equal(await field('Token MCP').count(), 0);
  await button('Já guardei').click();
  assert.equal(await field('Client Secret').count(), 0);
  assert.equal(await field('Client ID').count(), 1);
  await button('Novo site').click();
  await field('Nome do site').fill('  ');
  await field('Identificador').fill('blog-teste');
  await button('Cadastrar e gerar chaves').click();
  await dialog.getByRole('alert').waitFor();
  await field('Nome do site').fill('Site de teste');
  await button('Cadastrar e gerar chaves').click();
  await dialog.getByText(/Exibição única/).waitFor();
  await checkWidths(page);
  assert.equal(await field('Client Secret').getAttribute('type'), 'password');
  assert.equal(await field('Token MCP').getAttribute('type'), 'password');
  const first = await copyPair();
  const secret = await copy('Token MCP');
  assert.equal((await read(first)).status, 200);
  assert.equal((await read(pontok)).status, 401);
  assert.equal((await drafts(secret)).status, 200);
  await page.keyboard.press('Escape');
  assert.ok(await dialog.isVisible());
  await button('Já guardei').click();
  const feed = await copy('URL dos posts');
  assert.equal(feed, base + '/api/v1/posts');
  await guide.click();
  await copyGuide.click();
  const nextInstructions = await page.evaluate(() => window.testCopy);
  assert.equal(nextInstructions, instructions.replace('"pontok"', '"blog-teste"'));
  assert.ok(!nextInstructions.includes(secret) && !nextInstructions.includes('fc_client_'));
  assert.equal((await fetch(feed, { headers: { Authorization: first } })).status, 200);
  await button('Editar site').click();
  assert.ok(await field('Identificador').evaluate(input => input.readOnly));
  await field('Nome do site').fill('Blog do teste');
  await button('Salvar alterações').click();
  await dialog.getByText('Dados do site atualizados.').waitFor();

  await button('Revogar ambos').click();
  await button('Cancelar').click();
  assert.equal((await read(first)).status, 200);
  await confirm('Renovar par do site');
  const refreshed = await copyPair();
  assert.ok(refreshed !== first);
  assert.equal(await field('Token MCP').count(), 0);
  assert.equal((await read(first)).status, 401);
  assert.equal((await read(refreshed)).status, 200);
  assert.equal((await drafts(secret)).status, 200);
  await button('Já guardei').click();
  await confirm('Revogar token MCP');
  await button('Emitir token MCP').waitFor();
  assert.equal((await drafts(secret)).status, 401);
  assert.equal((await read(refreshed)).status, 200);
  await confirm('Renovar ambos');
  const bothRead = await copyPair();
  const bothWrite = await copy('Token MCP');
  await button('Já guardei').click();
  await confirm('Revogar ambos');
  await button('Emitir ambos').waitFor();
  assert.equal(await field('Client ID').count(), 0);
  assert.equal((await read(bothRead)).status, 401);
  assert.equal((await drafts(bothWrite)).status, 401);
  await button('Fechar').click();
  await dialog.waitFor({ state: 'detached' });
  assert.ok(await page.evaluate(() => !localStorage.length && !sessionStorage.length));
  await button('Blog do teste').click();
  await page.getByRole('heading', { name: 'O próximo post começa aqui' }).waitFor();
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const uploaded = page.waitForRequest(request => request.url() === base + '/admin/media?site=blog-teste' && request.method() === 'POST');
  await page.locator('input[type=file]').setInputFiles({
    name: 'teste.png', mimeType: 'image/png', buffer: Buffer.from(base64, 'base64'),
  });
  await uploaded;
  await page.locator('img.cover').evaluate(image => image.decode());
  await button('PontoK').click();
  assert.equal(await page.locator('img.cover').count(), 0);
  await checkWidths(page);
  return pontok;
}
