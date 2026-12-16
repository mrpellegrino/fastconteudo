import assert from 'node:assert/strict';

export async function checkClientSetup(page, base, checkWidths) {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        async writeText(text) {
          window.testCopy = text;
        },
      },
    });
  });
  const dialog = page.getByRole('dialog', { name: 'Conectar minha IA' });
  const button = (name) => dialog.getByRole('button', { name, exact: true });
  const field = (name) =>
    ['Site', 'Duração do acesso'].includes(name)
      ? dialog.getByRole('combobox', { name, exact: true })
      : dialog.getByLabel(name, { exact: true });
  const row = (name) => dialog.getByRole('listitem').filter({ hasText: name });
  const noLink = async () => {
    assert.equal(await field('Instrução privada').count(), 0);
    assert.ok(
      await dialog.evaluate(
        (element) => !element.outerHTML.includes('fc_setup_'),
      ),
    );
  };
  const checkLayout = async () => {
    await checkWidths(page);
    assert.ok(
      await dialog.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    );
  };
  async function issue(site, name, days, access) {
    await field('Nome da conexão').fill(name);
    await field('Duração do acesso').selectOption(String(days));
    if (access === 'write') await field('Edição e publicação').check();
    const request = page.waitForRequest(
      (req) =>
        req.method() === 'POST' &&
        req.url() === base + '/admin/sites/' + site + '/connections',
    );
    await button('Gerar instrução').click();
    assert.deepEqual((await request).postDataJSON(), { name, days, access });
    await button('Copiar para a IA').waitFor();
    await noLink();
    await button('Copiar para a IA').click();
    await dialog.getByText(/Instrução copiada/).waitFor();
    const prompt = await page.evaluate(() => window.testCopy);
    assert.ok(
      prompt.includes('site "' + site + '"') &&
        prompt.includes('get_site_config'),
    );
    assert.ok(!/fc_(write|client|id)_/.test(prompt));
    const links = prompt.match(/https?:\/\/\S+/g);
    assert.equal(links?.length, 1);
    assert.ok(links[0].startsWith(base + '/mcp/agent/'));
    const link = new URL(links[0]);
    assert.ok(/^#fc_setup_[a-zA-Z0-9_-]+$/.test(link.hash));
    assert.ok(
      await page.evaluate(() => !localStorage.length && !sessionStorage.length),
    );
    return link;
  }
  await page
    .getByRole('button', { name: 'Conectar minha IA', exact: true })
    .click();
  await dialog.waitFor();
  assert.equal(await field('Site').inputValue(), 'pontok');
  assert.equal(await field('Duração do acesso').inputValue(), '30');
  assert.ok(await field('Somente leitura').isChecked());
  await checkLayout();
  const name = 'Codex privado';
  const link = await issue('pontok', name, 90, 'read');
  await button('Mostrar instrução').click();
  assert.ok(
    await field('Instrução privada').evaluate(
      (node) => node.value === window.testCopy,
    ),
  );
  await checkLayout();
  // O aplicativo do operador nunca recebe o Bearer. A IA externa ativa o link.
  const md = await fetch(link);
  assert.equal(md.status, 200);
  const activation = await fetch(link.href.split('.md#')[0] + '/activate', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + link.hash.slice(1) },
  });
  assert.ok(activation.ok);
  const result = await activation.json();
  assert.ok(
    result.site === 'pontok' && result.access === 'read' && result.token,
  );
  await button('Atualizar').click();
  await row(name).getByText('Ativa', { exact: true }).waitFor();
  await noLink();
  await issue('pontok', 'Editor', 365, 'write');
  await button('Mostrar instrução').click();
  await field('Site').selectOption('biddinghand');
  await noLink();
  assert.equal(await row('Editor').count(), 0);
  assert.ok(await field('Somente leitura').isChecked());
  await field('Site').selectOption('pontok');
  await row('Editor').getByText('Aguardando instalação').waitFor();
  await noLink();
  await row('Editor').getByText('Revogar acesso').click();
  await button('Cancelar').click();
  await row('Editor').getByText('Revogar acesso').click();
  await checkLayout();
  await button('Confirmar revogação').click();
  await row('Editor').getByText('Revogada', { exact: true }).waitFor();
  await row(name).getByText('Ativa', { exact: true }).waitFor();
  await button('Gerenciar sites').click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Conectar minha IA' })
    .click();
  await row(name).getByText('Revogar acesso').click();
  await button('Confirmar revogação').click();
  await row(name).getByText('Revogada', { exact: true }).waitFor();
  await button('Fechar').click();
  await dialog.waitFor({ state: 'detached' });
}
