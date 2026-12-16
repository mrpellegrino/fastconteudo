import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function withPanel(runJourney, prepare) {
  const directory = await mkdtemp(join(tmpdir(), 'fastconteudo-ui-'));
  let backend, frontend, browser;
  try {
    if (prepare) await prepare(directory);
    const username = 'operador-teste';
    const password = randomBytes(32).toString('hex');
    const apiPort = 19000 + Math.floor(Math.random() * 10000),
      uiPort = apiPort + 10001;
    const production = process.env.FASTCONTEUDO_TEST_SAME_ORIGIN === '1';
    const base = `http://127.0.0.1:${apiPort}`,
      ui = production ? base : `http://127.0.0.1:${uiPort}`;
    const dist = join(directory, 'frontend');
    if (production) {
      execFileSync(
        process.execPath,
        ['node_modules/vite/bin/vite.js', 'build', '--outDir', dist],
        {
          env: { ...process.env, VITE_API_URL: '' },
        },
      );
    } else {
      frontend = spawn(
        process.execPath,
        [
          'node_modules/vite/bin/vite.js',
          '--host',
          '127.0.0.1',
          '--port',
          String(uiPort),
          '--strictPort',
        ],
        { env: { ...process.env, VITE_API_URL: base }, stdio: 'ignore' },
      );
    }
    backend = spawn(process.execPath, ['dist/main.js'], {
      cwd: resolve('../backend'),
      env: {
        ...process.env,
        ADMIN_USERNAME: username,
        ADMIN_PASSWORD: password,
        DATA_DIR: directory,
        PORT: String(apiPort),
        HOST: '127.0.0.1',
        CORS_ORIGINS: ui,
        FRONTEND_DIR: production ? dist : '',
        NODE_ENV: production ? 'production' : 'test',
      },
      stdio: 'ignore',
    });
    for (const origin of [base + '/health', ui]) {
      let ready = false;
      for (let attempt = 0; attempt < 150; attempt++) {
        try {
          if ((await fetch(origin)).ok) {
            ready = true;
            break;
          }
        } catch {}
        await delay(100);
      }
      assert.ok(ready, 'Serviço de teste deve iniciar');
    }
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(ui);
    await page.getByText('● Serviço disponível', { exact: true }).waitFor();
    const userField = page.getByLabel('Usuário', { exact: true });
    const passwordField = page.getByLabel('Senha', { exact: true });
    const enter = page.getByRole('button', { name: 'Entrar', exact: true });
    await userField.fill(username);
    await passwordField.fill('tentativa-incorreta');
    await enter.click();
    await page.getByText('Usuário ou senha inválidos.', { exact: true }).waitFor();
    assert.equal(await passwordField.inputValue(), '');
    let token;
    async function login() {
      await userField.fill(username);
      await passwordField.fill(password);
      const loggedIn = page.waitForResponse(response =>
        response.url().endsWith('/admin/login') && response.request().method() === 'POST');
      await enter.click();
      const response = await loggedIn;
      assert.equal(response.status(), 200);
      token = (await response.json()).token;
      assert.ok(token);
      await page.getByRole('button', { name: 'Gerenciar sites' }).waitFor();
    }
    await login();
    await runJourney({ page, base, token, login });
    assert.deepEqual(errors, []);
    await page.getByRole('button', { name: 'Sair', exact: true }).click();
    await enter.waitFor();
    assert.equal((await fetch(base + '/admin/sites', {
      headers: { Authorization: 'Bearer ' + token },
    })).status, 401);
  } finally {
    await browser?.close();
    for (const child of [frontend, backend])
      if (child?.exitCode === null) {
        const exit = new Promise((resolve) => child.once('exit', resolve));
        child.kill();
        await exit;
      }
    await rm(directory, { recursive: true, force: true });
  }
}
