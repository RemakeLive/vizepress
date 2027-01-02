import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdir,
  mkdtemp,
  rm,
  cp,
  writeFile,
  readFile,
  readdir,
  stat,
  rename,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const [archive, ...extra] = process.argv.slice(2)
assert.equal(extra.length, 0, 'Usage: npm run test:pack -- [archive]')
const temp = await mkdtemp(resolve(tmpdir(), 'vizepress-test-'))
const run = (cmd: string, args: string[], cwd: string) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', timeout: 180000 })
const browser = await chromium.launch().catch(async (error: unknown) => {
  await rm(temp, { recursive: true, force: true })
  throw error
})
try {
  const packed = archive ?? run(
    'npm',
    ['pack', '--offline', '--silent', '--pack-destination', temp],
    process.cwd(),
  ).trim().split('\n').at(-1)
  assert.ok(packed, 'npm pack did not produce an archive')
  const tarball = archive ? resolve(archive) : resolve(temp, packed)
  assert.ok((await stat(tarball)).isFile(), 'Expected a packed archive')
  for (const [name, base] of [
    ['guide', '/'],
    ['library', '/ui/'],
    ['locales', '/product/manual/'],
    ['showcase', '/book/'],
    ['legacy', '/manual/'],
  ] as const) {
    const root = resolve(temp, name)
    const legacy = name === 'legacy'
    const configured = legacy || name === 'showcase'
    const configDir = legacy ? '.vitepress' : '.vizepress'
    const installed = legacy ? 'vitepress' : '@remakelive/vizepress'
    await cp('examples/' + (legacy ? 'showcase' : name), root, {
      recursive: true,
      filter: (path) =>
        !['node_modules', 'dist', 'cache', '.temp', '.vitepress', '.vizedocs'].includes(
          path.split('/').pop() ?? '',
        ),
    })
    if (legacy) {
      await rename(resolve(root, '.vizepress'), resolve(root, configDir))
      const legacyRoot = resolve(root, configDir)
      for (const file of await readdir(legacyRoot, { recursive: true })) {
        if (!/\.(ts|vue)$/.test(file)) continue
        const path = resolve(legacyRoot, file)
        await writeFile(
          path,
          (await readFile(path, 'utf8')).replaceAll(
            "from '@remakelive/vizepress",
            "from 'vitepress",
          ),
        )
      }
      const configPath = resolve(root, '.vitepress/config.ts')
      const stepperPath = resolve(root, 'components/Stepper.vue')
      await writeFile(
        stepperPath,
        (await readFile(stepperPath, 'utf8')).replace(
          '<template>',
          '<template><img id="asset" src="/mark.svg" alt="" width="24" />',
        ),
      )
      await writeFile(
        configPath,
        (await readFile(configPath, 'utf8'))
          .replace(
            'cleanUrls: true,',
            'cleanUrls: true, scrollOffset: 80, metaChunk: false,',
          )
          .replace('math: true', `math: true, codeCopyButtonTitle: 'Copy "example"'`)
          .replace(
            "outline: { level: [2, 3], label: 'On this page' }",
            "outlineTitle: 'Legacy outline', legacyProbe: 'Before</script>after'",
          )
          .replace(
            "provider: 'local'",
            "provider: 'local', options: { disableDetailedView: true }",
          ),
      )
      await writeFile(
        resolve(root, 'legacy.md'),
        `# Legacy theme

<script setup lang="ts">
import { getScrollOffset, useData } from 'vitepress'
import { useSidebar } from 'vitepress/dist/client/theme-default/composables/sidebar.js'
import { useLocalNav } from 'vitepress/dist/client/theme-default/composables/local-nav.js'
import { useAside } from 'vitepress/dist/client/theme-default/composables/aside.js'
import BarMenu from 'vitepress/dist/client/theme-default/components/VPNavBarMenuGroup.vue'
import ScreenMenu from 'vitepress/dist/client/theme-default/components/VPNavScreenMenuGroup.vue'
import Moon from 'vitepress/dist/client/theme-default/components/icons/VPIconMoon.vue'
const { hasSidebar } = useSidebar()
const { hasLocalNav } = useLocalNav()
const { theme } = useData()
const { isAsideEnabled } = useAside()
const items = [{ text: 'Read the guide', link: '/guide/start' }]
</script>

## Section

<p id="state">{{ getScrollOffset() }} {{ hasSidebar }} {{ hasLocalNav }} {{ isAsideEnabled }}</p>
<p id="site-value">{{ theme.legacyProbe }}</p>
<Moon id="legacy-icon" />
<BarMenu :item="{ text: 'Desktop versions', items }" />
<ScreenMenu text="Mobile versions" :items="items" />
`,
      )
    }
    // Seed the dependency tree from the frozen local cache. Install the package itself via npm.
    await cp('bun.lock', resolve(root, 'bun.lock'))
    await cp('package.json', resolve(root, 'package.json'))
    run('bun', ['ci', '--offline'], root)
    await writeFile(
      resolve(root, 'package.json'),
      JSON.stringify({
        name,
        private: true,
        type: 'module',
        devDependencies: { '@types/node': '26.6.11' },
        dependencies: {
          vue: '3.5.47',
          [installed]: 'file:' + tarball,
          ...(name === 'showcase' && {
            '@docsearch/js': '4.7.1',
            '@docsearch/css': '4.7.1',
            '@docsearch/sidepanel-js': '4.7.1',
          }),
          ...((name === 'showcase' || legacy) && { 'markdown-it-mathjax3': '4.3.2' }),
        },
      }),
    )
    run('npm', ['install', '--offline', '--no-audit', '--no-fund'], root)
    if (name === 'guide') {
      const packageRoot = resolve(root, 'node_modules', installed)
      const theme = 'client/theme-default'
      for (const file of ['LICENSE', 'THIRD-PARTY-NOTICES.md']) {
        assert.deepEqual(await readFile(resolve(packageRoot, file)), await readFile(file), file)
      }
      for (const asset of ['fonts/LICENSE.txt', 'styles/icons.css', 'styles/base.css']) {
        const source = await readFile(resolve('src', theme, asset))
        assert.deepEqual(await readFile(resolve(packageRoot, 'dist', theme, asset)), source, asset)
      }
    }
    if (configured || name === 'guide') {
      run(process.execPath, ['--input-type=module', '-e', `
        import assert from 'node:assert/strict'
        import * as api from '${installed}'
        assert.equal(typeof api.defineConfig, 'function')
        assert.equal(typeof api.buildSite, 'function')
        assert.ok(!('useData' in api) && !('ClientOnly' in api))
      `], root)
    }
    if (name === 'showcase') {
      const guide = resolve(root, 'client-api.md')
      await writeFile(guide, `# Client API

<script setup lang="ts">
import { useData } from '@remakelive/vizepress/client'
const { page } = useData()
</script>

<p id="client-api">{{ page.relativePath }}</p>
`)
    }
    if (name === 'guide') {
      const modules = await readdir(resolve(root, 'node_modules'))
      const installReport = process.env.DOCS_INSTALL_REPORT
      if (installReport) {
        const files = await readdir(resolve(root, 'node_modules'), {
          recursive: true,
          withFileTypes: true,
        })
        let bytes = 0
        for (const entry of files)
          if (entry.isFile())
            bytes += (await stat(resolve(entry.parentPath, entry.name))).size
        await writeFile(
          installReport,
          JSON.stringify(
            {
              platform: process.platform,
              arch: process.arch,
              node: process.version,
              consumer: 'guide',
              regularFileBytes: bytes,
              vue: '3.5.47',
              nodeTypes: '26.6.11',
            },
            null,
            2,
          ) + '\n',
        )
      }
      for (const dep of [
        'sharp',
        'svgo',
        'mathjax-full',
        'markdown-it-mathjax3',
        'mark.js',
        'focus-trap',
      ]) {
        assert.ok(!modules.includes(dep), 'Unexpected default dependency ' + dep)
      }
      assert.ok(
        !(await readdir(resolve(root, 'node_modules/@docsearch')).catch(() => [])).length,
      )
      await writeFile(
        resolve(root, 'consumer.ts'),
        `
        import { buildSite, type Options, type VizePressData, type VitePressData } from '@remakelive/vizepress'
        // @ts-expect-error The Node root must not advertise browser-only values.
        import { useData } from '@remakelive/vizepress'
        // @ts-expect-error Browser-only components belong in the client entry.
        import { ClientOnly } from '@remakelive/vizepress'
        import {VPButton, VPImage} from '@remakelive/vizepress/theme'
        import { BuildCache } from '@remakelive/vizepress/docs-cache'
        import { DependencyGraph } from '@remakelive/vizepress/docs-graph'
        import { renderPool } from '@remakelive/vizepress/docs-ssr'
        import { compactBlocks } from '@remakelive/vizepress/docs-static'
        import { decodeLocale } from '@remakelive/vizepress/docs-search'
        import { encodeLocale } from '@remakelive/vizepress/search-encoder'
        import { compilerKey } from '@remakelive/vizepress/docs-compiler'
        import { staticArticle } from '@remakelive/vizepress/docs-content'
        import { reuseShell } from '@remakelive/vizepress/docs-incremental'
        import { OutputSession } from '@remakelive/vizepress/docs-output'
        import { createPrefetchQueue } from '@remakelive/vizepress/docs-prefetch'
        import type { AssetOptions } from '@remakelive/vizepress/docs-assets'
        type Theme = { accent: 'blue' | 'green' }
        declare const previous: VitePressData<Theme>
        const current: VizePressData<Theme> = previous
        const compatible: VitePressData<Theme> = current
        const accent: Theme['accent'] = compatible.theme.value.accent
        // @ts-expect-error The new name preserves the theme parameter.
        const invalidAccent: 'purple' = current.theme.value.accent
        const key: string = compilerKey('source', 'client', {})
        const content: string | undefined = staticArticle('test')?.html
        const out = new OutputSession('stage', 'dist')
        const queue = createPrefetchQueue(async () => {})
        const media: AssetOptions = { precompress: ['br'] }
        // @ts-expect-error Client and server are the only compilation targets.
        compilerKey('source', 'worker', {})
        const cache = await BuildCache.open('file', 'version')
        const shell = reuseShell(cache, true, [])
        // @ts-expect-error A plain object cannot replace the cache instance.
        reuseShell({}, true, [])
        const page: string | undefined = cache.get<string>('id','key')
        const graph = new DependencyGraph()
        graph.track('page',['template'])
        const dirty: Set<string> = graph.affected(['template'])
        const pool = renderPool('entry',2,async content=>({content,vpIcons:new Set<string>()}))
        const html: string = (await pool.render('/')).content
        const source: string | undefined = compactBlocks([html])[0]
        const json: string = await decodeLocale(encodeLocale('{}'))
        // @ts-expect-error Worker count must be numeric.
        renderPool('entry','2',async content=>({content,vpIcons:new Set<string>()}))
        type ButtonProps = InstanceType<typeof VPButton>['$props']
        type ImageProps = InstanceType<typeof VPImage>['$props']
        const button: ButtonProps = {size: 'medium'}
        // @ts-expect-error Invalid component size.
        const invalid: ButtonProps = {size: 'giant'}
        // @ts-expect-error Images must be URLs or themeable objects.
        const image: ImageProps = {image: 42}
        const settings: Options = {base: '/docs/'}
        const result: number = (await buildSite(settings)).pages
        // @ts-expect-error Ports must be numbers.
        buildSite({port:'4173'})
      `,
      )
      run(
        resolve('node_modules/.bin/tsc'),
        [
          '--noEmit',
          '--strict',
          '--noUncheckedIndexedAccess',
          '--exactOptionalPropertyTypes',
          '--module',
          'NodeNext',
          '--lib',
          'es2023,dom,dom.iterable,esnext.temporal',
          '--types',
          'node',
          '--target',
          'ES2023',
          'consumer.ts',
        ],
        root,
      )
      await writeFile(resolve(root, 'theme-consumer.ts'), `
        import { ClientOnly, useData, type Theme } from '@remakelive/vizepress/client'
        import DefaultTheme from '@remakelive/vizepress/theme'
        const theme = { extends: DefaultTheme } satisfies Theme
        const relativePath: string = useData().page.value.relativePath
        export { ClientOnly, relativePath, theme }
      `)
      run(resolve('node_modules/.bin/tsc'), [
        '--noEmit', '--strict', '--module', 'Preserve', '--moduleResolution', 'Bundler',
        '--lib', 'es2023,dom,dom.iterable,esnext.temporal', '--types', 'node', 'theme-consumer.ts',
      ], root)
    }
    const command = resolve(root, 'node_modules/.bin/', legacy ? 'vitepress' : 'vizepress')
    if (name === 'guide') {
      // A nested site shares the consumer's hoisted runtime dependencies.
      const docs = await mkdtemp(resolve(root, 'nested-docs-'))
      const profile = resolve(docs, 'profile.json')
      await writeFile(resolve(docs, 'index.md'), '# Nested guide')
      const buildNested = () =>
        execFileSync(command, ['build', docs], {
          cwd: root,
          timeout: 180000,
          env: {
            ...process.env,
            VIZEDOCS_CONTENT: '1',
            VIZEDOCS_INCREMENTAL: 'packed',
            VIZEDOCS_PROFILE: profile,
          },
        })
      buildNested()
      buildNested()
      const { counters }: { counters: Record<string, number> } = JSON.parse(
        await readFile(profile, 'utf8'),
      )
      assert.equal(counters.clientBundleHits, 1)
      assert.equal(counters.serverBundleHits, 1)
      await rm(docs, { recursive: true, force: true })

      const help = run(command, ['--help'], root)
      assert.match(help, /vizepress/)
      assert.match(help, /\.vizepress\/config\.ts/)
      assert.match(help, /\.vitepress/)
      assert.throws(
        () =>
          execFileSync(command, ['dev', '--port', 'invalid'], {
            cwd: root,
            stdio: 'pipe',
            timeout: 5000,
          }),
        /Expected --port/,
      )
    }
    const log = run(command, ['build', '--base', base], root)
    assert.match(log, /\[vize\]/)
    const site = resolve(root, configured ? configDir + '/dist' : 'dist/vizepress')
    const read = (file: string) => readFile(resolve(site, file), 'utf8')
    const {
      previewSite,
      devSite,
      scaffold,
      resolveConfig,
      ScaffoldThemeType,
    }: typeof import('../src/index.ts') = await import(
      pathToFileURL(resolve(root, 'node_modules', installed, 'dist/index.js')).href
    )
    if (configured) {
      const config = await resolveConfig(root, 'build', 'production')
      assert.equal(resolve(config.outDir), site)
      assert.equal(resolve(config.tempDir), resolve(root, configDir, '.temp'))
      assert.equal(resolve(config.cacheDir), resolve(root, configDir, 'cache'))
      assert.equal(resolve(config.themeDir), resolve(root, configDir, 'theme'))
    }
    const server = await previewSite({ root, base, port: 0 })
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    const errors: string[] = []
    await page.route('**/*', (route) =>
      new URL(route.request().url()).hostname === '127.0.0.1'
        ? route.continue()
        : route.abort(),
    )
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (/hydration/i.test(msg.text())) errors.push(page.url() + ' ' + msg.text())
    })
    page.on('request', (req) => {
      if (
        new URL(req.url()).origin.startsWith('http') &&
        new URL(new URL(req.url()).origin).hostname !== '127.0.0.1'
      )
        errors.push(req.url())
    })
    try {
      const url = 'http://127.0.0.1:' + portOf(server.httpServer) + base
      await page.goto(url)
      await page.waitForFunction(() =>
        Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
      )
      if (name === 'showcase') {
        assert.match(await read('client-api.html'), /id="client-api">client-api.md/)
        await page.goto(url + 'client-api')
        await page.locator('#client-api', { hasText: 'client-api.md' }).waitFor()
        await page.goto(url)
      }
      if (configured) {
        assert.equal((await read('index.html')).includes('chunks/metadata.'), !legacy)
        await page.locator('.LandingHero img').first().waitFor()
        assert.ok(
          await page
            .locator('.LandingHero img')
            .first()
            .evaluate((img) => img instanceof HTMLImageElement && img.naturalWidth > 0),
        )
        await page.getByText('Get started', { exact: true }).click()
        await page.waitForURL(url + 'guide/start')
        await page
          .locator('.VPSidebar')
          .getByRole('link', { name: 'Vue components and live demos' })
          .click()
        await page.waitForURL(url + 'guide/vue')
        await page.getByRole('button', { name: 'Add one' }).click()
        await page.getByText('Count: 4').waitFor()
        await page.reload()
        await page.getByText('Count: 3').waitFor()
        if (legacy) {
          assert.equal(
            await page.locator('#asset').getAttribute('src'),
            base + 'mark.svg',
          )
          assert.ok(
            await page
              .locator('#asset')
              .evaluate((img) => img instanceof HTMLImageElement && img.naturalWidth > 0),
          )
        }
        await page.locator('.VPNavBarAppearance button').click()
        await page.locator('html.dark').waitFor()
        await page.setViewportSize({ width: 390, height: 820 })
        await page.locator('.VPNavBarHamburger').click()
        await page.locator('.VPNavScreen').waitFor()
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        )
        const plain = await browser.newPage({ javaScriptEnabled: false })
        await plain.goto(url + 'guide/vue')
        assert.match(await plain.locator('main').innerText(), /Count: 3/)
        await plain.close()
        assert.equal((await fetch(url + 'not-a-page')).status, 404)
        assert.doesNotMatch(await read('llms.md'), /markdown\/index.md/)
        await page.goto(url + 'guide/markdown')
        await page.locator('main mjx-container svg').first().waitFor()
        assert.match(await read('guide/markdown.html'), /<mjx-container/)
        if (legacy) {
          await page.setViewportSize({ width: 1440, height: 920 })
          await page
            .locator('.outline-title', { hasText: 'Legacy outline' })
            .first()
            .waitFor()
          assert.equal(
            await page.locator('button.copy').first().getAttribute('title'),
            'Copy "example"',
          )
          await page.keyboard.press('Control+k')
          await page.locator('#localsearch-input').waitFor()
          assert.equal(await page.locator('.toggle-layout-button').count(), 0)
          await page.keyboard.press('Escape')
          await page.goto(url + 'legacy')
          await page.locator('#state', { hasText: '80 true true true' }).waitFor()
          await page.locator('svg#legacy-icon').waitFor({ state: 'attached' })
          assert.match(
            await page.locator('#site-value').innerText(),
            /Before<\/script>after/,
          )
          for (const name of ['Desktop versions', 'Mobile versions']) {
            const button = page.getByRole('button', { name })
            await button.press('Enter')
            const group = button.locator('..')
            const link = group.getByRole('link', { name: 'Read the guide' })
            await link.waitFor()
            assert.equal(await link.getAttribute('href'), base + 'guide/start')
            await button.press('Enter')
          }
        }
      } else if (name === 'guide') {
        await page.getByText('Read the guide').click()
        await page.waitForURL(url + 'setup.html#install')
        assert.equal(
          (await page.locator('#install').innerText()).replaceAll('\u200b', '').trim(),
          'Installation',
        )
        assert.match(await read('llms.md'), /markdown\/setup.md/)
        assert.match(await read('markdown/setup.md'), /terminal/)
        assert.equal(
          (await (await fetch(url + 'sample.txt')).text()).trim(),
          'Example file',
        )
      } else if (name === 'library') {
        assert.match(await read('index.html'), /<button>Clicks: 0<\/button>/)
        await page.getByRole('button', { name: 'Clicks: 0' }).click()
        await page.getByText('Clicks: 1').waitFor()
      } else {
        await page.getByText('Japanese edition').click()
        await page.waitForURL(url + 'ja/')
        await page.locator('.VPNavBarSearchButton').click()
        await page.locator('#localsearch-input').fill('absent')
        await page.locator('.no-results').waitFor()
        await page.locator('#localsearch-input').fill('設定')
        await page.locator('#localsearch-list [role=option]').first().waitFor()
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('html').getAttribute('lang'), 'ja')
        for (const path of ['search.json', 'llms.md'])
          assert.doesNotMatch(await read(path), /selector|draft/i)
        assert.ok(!(await readdir(site)).includes('_draft.html'))
      }
    } finally {
      await server.close()
    }
    if (name === 'library') {
      const dev = await devSite({ root, base, port: 0 })
      try {
        await page.goto('http://127.0.0.1:' + portOf(dev.httpServer) + base)
        await page.getByRole('button', { name: 'Clicks: 0' }).click()
        await page.getByText('Clicks: 1').waitFor()
        await writeFile(resolve(root, 'docs/index.md'), '# Edited page\n')
        await page.locator('main h1', { hasText: 'Edited page' }).waitFor()
      } finally {
        await dev.close()
      }
    }
    if (name === 'guide') {
      const prior = await read('index.html')
      await writeFile(resolve(root, 'docs/index.md'), '[Broken](missing.md)')
      assert.throws(
        () => execFileSync(command, ['build'], { cwd: root, stdio: 'pipe' }),
        /broken link/,
      )
      assert.equal(await read('index.html'), prior)
    }
    if (name === 'showcase') {
      const prior = await read('index.html')
      const config = resolve(root, configDir, 'config.ts')
      await writeFile(
        config,
        (await readFile(config, 'utf8')).replace(
          'cleanUrls: true,',
          'cleanUrls: true, buildEnd() { throw Error("rollback trial") },',
        ),
      )
      assert.throws(
        () => execFileSync(command, ['build'], { cwd: root, stdio: 'pipe' }),
        /rollback trial/,
      )
      assert.equal(await read('index.html'), prior)
      assert.ok(
        !(await readdir(resolve(root, configDir))).some((path) =>
          path.startsWith('dist.build-'),
        ),
      )
    }
    if (configured) {
      const check = resolve(root, 'check-scaffold.ts')
      await writeFile(
        check,
        `import { scaffold } from '${installed}'
         import assert from 'node:assert/strict'
         await scaffold({ root: 'safe-site' })
         await assert.rejects(scaffold({ root: 'second-site' }), /script already exists/)`,
      )
      run(process.execPath, [check], root)
      assert.ok(!(await readdir(root)).includes('second-site'))
      const manifest = JSON.parse(
        await readFile(resolve(root, 'package.json'), 'utf8'),
      ) as {
        scripts: Record<string, string>
      }
      assert.equal(manifest.scripts['docs:build'], 'vizepress build safe-site')
      const starter = resolve(root, 'starter')
      await scaffold({
        root: starter,
        injectNpmScripts: false,
        theme: ScaffoldThemeType.DefaultCustom,
      })
      assert.ok(
        (await readFile(resolve(starter, configDir, 'config.ts'), 'utf8')).includes(
          "from '" + installed + "'",
        ),
      )
      await assert.rejects(
        scaffold({ root: starter, injectNpmScripts: false }),
        /existing site/,
      )
      run(command, ['build', 'starter'], root)
      assert.match(
        await readFile(resolve(starter, configDir, 'dist/api-examples.html'), 'utf8'),
        /Runtime API Examples · My Awesome Project/,
      )
    }
    if (name === 'showcase') {
      // Exercise the optional SDK and its styles without making a search request.
      await writeFile(
        resolve(root, 'starter/.vizepress/config.ts'),
        `export default {
        themeConfig: { search: { provider: 'algolia', options: {
          appId: 'fixture', apiKey: 'fixture', indexName: 'fixture'
        } } }
      }`,
      )
      run(command, ['build', 'starter'], root)
      const chunks = await readdir(resolve(root, 'starter/.vizepress/dist/assets'), {
        recursive: true,
      })
      assert.ok(chunks.some((file) => file.includes('VPAlgoliaSearchBox')))
    }
    if (legacy) {
      const chunks = await readdir(resolve(site, 'assets'), { recursive: true })
      assert.ok(
        !chunks.some(
          (file) => file.includes('@localSearchPreview') || file.startsWith('search/'),
        ),
      )
    }
    await page.close()
    assert.deepEqual(errors, [])
    console.log('Passed', name, base)
  }
  await checkIsolatedWorkspace(tarball)
} finally {
  await browser.close()
  await rm(temp, { recursive: true, force: true })
}
function portOf(server: { address(): string | { port: number } | null } | null) {
  const address = server?.address()
  assert.ok(address && typeof address !== 'string')
  return address.port
}


async function checkIsolatedWorkspace(tarball: string) {
  const root = resolve(temp, 'isolated')
  const docs = resolve(root, 'docs')
  await mkdir(resolve(docs, '.vizepress'), { recursive: true })
  await writeFile(resolve(root, 'package.json'), JSON.stringify({
    private: true, workspaces: ['docs'],
  }))
  await writeFile(resolve(docs, 'package.json'), JSON.stringify({
    name: 'isolated-docs',
    private: true,
    type: 'module',
    dependencies: { vue: '3.5.47', '@remakelive/vizepress': 'file:' + tarball },
  }))
  await writeFile(resolve(docs, 'index.md'), '# Isolated workspace')
  await writeFile(resolve(docs, '.vizepress/config.ts'),
    "export default { themeConfig: { search: { provider: 'local' } } }")
  run('bun', ['install', '--prefer-offline', '--linker', 'isolated'], root)
  const result = spawnSync(process.execPath, ['--input-type=module'], {
    cwd: docs,
    encoding: 'utf8',
    timeout: 60000,
    input: `
      import { devSite } from '@remakelive/vizepress'
      const server = await devSite({ port: 0 })
      try {
        await server.waitForRequestsIdle()
      } finally {
        await server.close()
      }
    `,
  })
  assert.equal(result.status, 0, result.error?.message ?? result.stderr)
  assert.doesNotMatch(result.stdout + result.stderr, /optimizeDeps\.include/)
  console.log('Passed isolated Bun workspace')
}
