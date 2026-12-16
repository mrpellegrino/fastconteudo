import assert from 'node:assert/strict';

function headers(key) {
  return { Authorization: 'Bearer ' + key };
}

export async function checkSiteManagement(page, base, checkWidths) {
  const button = name => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const field = name => dialog.getByLabel(name, { exact: true });
  const origins = dialog.getByRole('textbox', { name: 'Origens permitidas' });
  const confirm = async name => {
    await button(name).click();
    await button('Confirmar').click();
  };
  const read = key => fetch(base + '/api/v1/posts?site=blog-teste', { headers: headers(key) });
  const drafts = key => fetch(base + '/admin/posts?site=blog-teste', { headers: headers(key) });

  // Confere o conteúdo copiado sem tocar na área de transferência do operador.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(text) {
        for (const input of document.querySelectorAll('dialog input')) {
          if (input.value === text) input.dataset.copied = 'yes';
        }
      },
    } });
  });
  async function copy(name) {
    await button('Copiar ' + name).click();
    assert.ok(await field(name).evaluate(input => input.dataset.copied === 'yes'));
    return field(name).inputValue();
  }
  await button('Gerenciar sites').click();
  assert.equal(await dialog.getByRole('combobox', { name: 'Site' }).inputValue(), 'pontok');
  assert.equal(await copy('URL'), base + '/api/v1/posts?site=pontok');
  await checkWidths(page);
  await confirm('Emitir API Key');
  assert.equal(await field('Secret').count(), 0);
  const pontok = await copy('API Key');
  await button('Já guardei').click();
  assert.equal(await field('API Key').count(), 0);
  await button('Novo site').click();
  await field('Nome do site').fill('Site de teste');
  await field('Identificador').fill('blog-teste');
  await origins.fill('https://example.org/artigo');
  await button('Cadastrar e gerar chaves').click();
  await dialog.getByRole('alert').waitFor();
  await origins.fill('https://example.org\nhttp://localhost:3411');
  await button('Cadastrar e gerar chaves').click();
  await dialog.getByText(/Exibição única/).waitFor();
  await checkWidths(page);
  assert.equal(await field('API Key').getAttribute('type'), 'password');
  assert.equal(await field('Secret').getAttribute('type'), 'password');
  const first = await copy('API Key');
  const secret = await copy('Secret');
  assert.equal((await read(first)).status, 200);
  assert.equal((await read(pontok)).status, 401);
  assert.equal((await drafts(secret)).status, 200);
  await page.keyboard.press('Escape');
  assert.ok(await dialog.isVisible());
  await button('Já guardei').click();
  assert.equal(await copy('URL'), base + '/api/v1/posts?site=blog-teste');
  await button('Editar site').click();
  assert.ok(await field('Identificador').evaluate(input => input.readOnly));
  await field('Nome do site').fill('Blog do teste');
  await origins.fill('');
  await button('Salvar alterações').click();
  await dialog.getByText('Dados do site atualizados.').waitFor();

  await button('Revogar ambas').click();
  await button('Cancelar').click();
  assert.equal((await read(first)).status, 200);
  await confirm('Renovar API Key');
  const refreshed = await copy('API Key');
  assert.ok(refreshed !== first);
  assert.equal(await field('Secret').count(), 0);
  assert.equal((await read(first)).status, 401);
  assert.equal((await read(refreshed)).status, 200);
  assert.equal((await drafts(secret)).status, 200);
  await button('Já guardei').click();
  await confirm('Revogar Secret');
  await button('Emitir Secret').waitFor();
  assert.equal((await drafts(secret)).status, 401);
  assert.equal((await read(refreshed)).status, 200);
  await confirm('Renovar ambas');
  const bothRead = await copy('API Key');
  const bothWrite = await copy('Secret');
  await button('Já guardei').click();
  await confirm('Revogar ambas');
  await button('Emitir ambas').waitFor();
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
