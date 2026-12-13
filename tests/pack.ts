import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, cp, writeFile, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const temp = await mkdtemp(resolve(tmpdir(), 'vizedocs-test-'));
const run = (cmd: string, args: string[], cwd: string) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', timeout: 60000 });
const browser = await chromium.launch();
try {
  const tarball = resolve(
    temp,
    run('npm', ['pack', '--offline', '--silent', '--pack-destination', temp], process.cwd()).trim(),
  );
  for (const [name, base] of [
    ['guide', '/'],
    ['library', '/ui/'],
    ['locales', '/product/manual/'],
  ] as const) {
    const root = resolve(temp, name);
    await cp('examples/' + name, root, {
      recursive: true,
      filter: (path) => !['node_modules', 'dist'].includes(path.split('/').pop() ?? ''),
    });
    // Seed the dependency tree from the frozen local cache. Install the package itself via npm.
    await cp('bun.lock', resolve(root, 'bun.lock'));
    await cp('package.json', resolve(root, 'package.json'));
    run('bun', ['ci', '--offline'], root);
    await writeFile(
      resolve(root, 'package.json'),
      JSON.stringify({
        name,
        private: true,
        type: 'module',
        devDependencies: { '@types/node': '26.6.11' },
        dependencies: { vue: '3.5.47' },
      }),
    );
    run('npm', ['install', '--offline', '--no-audit', '--no-fund', tarball], root);
    if (name === 'guide') {
      await writeFile(
        resolve(root, 'consumer.ts'),
        `
        import {buildSite, type Options} from '@tiktools/vize-docs'
        const settings: Options = {base: '/docs/'}
        const result: number = (await buildSite(settings)).pages
        // @ts-expect-error Ports must be numbers.
        buildSite({port:'4173'})
      `,
      );
      run(
        resolve('node_modules/.bin/tsc'),
        [
          '--noEmit',
          '--strict',
          '--module',
          'NodeNext',
          '--types',
          'node',
          '--target',
          'ES2023',
          'consumer.ts',
        ],
        root,
      );
    }
    const command = resolve(root, 'node_modules/.bin/vizedocs');
    const log = run(command, ['build', '--base', base], root);
    assert.match(log, /\[vize\]/);
    const site = resolve(root, 'dist/vizedocs');
    const read = (file: string) => readFile(resolve(site, file), 'utf8');
    const { previewSite, devSite }: typeof import('../src/index.ts') = await import(
      pathToFileURL(resolve(root, 'node_modules/@tiktools/vize-docs/dist/index.js')).href
    );
    const server = await previewSite({ root, base, port: 0 });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (/hydration/i.test(msg.text())) errors.push(msg.text());
    });
    page.on('request', (req) => {
      if (
        new URL(req.url()).origin.startsWith('http') &&
        new URL(new URL(req.url()).origin).hostname !== '127.0.0.1'
      )
        errors.push(req.url());
    });
    try {
      const url = 'http://127.0.0.1:' + portOf(server.httpServer) + base;
      await page.goto(url);
      await page.waitForSelector('#app[data-v-app], main h1');
      if (name === 'guide') {
        await page.getByText('Read the guide').click();
        await page.waitForURL(url + 'setup.html#install');
        assert.equal(await page.locator('#install').textContent(), 'Installation');
        assert.match(await read('llms.md'), /markdown\/setup.md/);
        assert.match(await read('markdown/setup.md'), /terminal/);
        assert.equal((await (await fetch(url + 'sample.txt')).text()).trim(), 'Example file');
      } else if (name === 'library') {
        assert.match(await read('index.html'), /<button>Clicks: 0<\/button>/);
        await page.getByRole('button').click();
        await page.getByText('Clicks: 1').waitFor();
      } else {
        await page.getByText('Japanese edition').click();
        await page.waitForURL(url + 'ja/');
        await page.getByRole('searchbox').fill('absent');
        await page.locator('nav a').waitFor({ state: 'hidden' });
        await page.getByRole('searchbox').fill('設定');
        await page.locator('nav a').waitFor();
        assert.equal(await page.locator('html').getAttribute('lang'), 'ja');
        for (const path of ['search.json', 'llms.md'])
          assert.doesNotMatch(await read(path), /selector|draft/i);
        assert.ok(!(await readdir(site)).includes('_draft.html'));
      }
    } finally {
      await server.close();
    }
    if (name === 'library') {
      const dev = await devSite({ root, base, port: 0 });
      try {
        await page.goto('http://127.0.0.1:' + portOf(dev.httpServer) + base);
        await page.getByRole('button').click();
        await page.getByText('Clicks: 1').waitFor();
        await writeFile(resolve(root, 'docs/index.md'), '# Edited page\n');
        await page.getByText('Edited page', { exact: true }).first().waitFor();
      } finally {
        await dev.close();
      }
    }
    if (name === 'guide') {
      const prior = await read('index.html');
      await writeFile(resolve(root, 'docs/index.md'), '[Broken](missing.md)');
      assert.throws(() => execFileSync(command, ['build'], { cwd: root, stdio: 'pipe' }), /broken link/);
      assert.equal(await read('index.html'), prior);
    }
    await page.close();
    assert.deepEqual(errors, []);
    console.log('Passed', name, base);
  }
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
}
function portOf(server: { address(): string | { port: number } | null } | null) {
  const address = server?.address();
  assert.ok(address && typeof address !== 'string');
  return address.port;
}
