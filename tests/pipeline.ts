import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdir,
  writeFile,
  readFile,
  mkdtemp,
  rm,
  symlink,
  readdir,
  stat,
  copyFile,
  rename,
} from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const root = await mkdtemp(join(tmpdir(), 'vd-pipeline-'))
const media = process.argv.includes('--media')
const src = (file: string, body: string) => writeFile(join(root, file), body)
const dist = join(root, '.vizepress/dist')
const read = (name: string) => readFile(join(dist, name), 'utf8')
const profile = join(root, 'profile.json')
const build = async (fails = false) => {
  const result = spawnSync(process.execPath, [resolve('dist/cli.js'), 'build', root], {
    encoding: 'utf8',
    env: {
      ...process.env,
      VIZEDOCS_PROFILE: profile,
      VIZEDOCS_INCREMENTAL: 'test',
      VIZEDOCS_COMPILER: '1',
      VIZEDOCS_OUTPUT: '1',
      VIZEDOCS_MANIFEST: '1',
      VIZEDOCS_CONTENT: '1',
      VIZEDOCS_WORKERS: '2',
      VIZEDOCS_ADDON: process.env.VIZEDOCS_ADDON ?? resolve('target/release/docs.node'),
    },
  })
  if (fails) {
    assert.notEqual(result.status, 0)
    assert.match(result.stderr + result.stdout, /dead link/)
  } else assert.equal(result.status, 0, result.stderr + result.stdout)
  const { counters } = JSON.parse(await readFile(profile, 'utf8')) as {
    counters: Record<string, number>
  }
  return counters
}
const api: typeof import('../src/index.ts') = await import(
  pathToFileURL(resolve('dist/index.js')).href
)
try {
  await mkdir(join(root, '.vizepress'))
  await mkdir(join(root, 'node_modules'))
  await symlink(resolve('node_modules/vue'), join(root, 'node_modules/vue'), 'dir')
  await src('package.json', '{"type":"module"}')
  if (media) {
    const tools = resolve(process.env.DOCS_MEDIA_ROOT ?? '.')
    for (const pkg of ['sharp', 'svgo'])
      await symlink(
        join(tools, 'node_modules', pkg),
        join(root, 'node_modules', pkg),
        'dir',
      )
    const sharp: (options: unknown) => {
      png: () => { toFile: (file: string) => Promise<void> }
    } = createRequire(join(root, 'package.json'))('sharp')
    await mkdir(join(root, 'public'))
    await sharp({
      create: { width: 128, height: 64, channels: 3, background: '#554488' },
    })
      .png()
      .toFile(join(root, 'public/photo.png'))
    await copyFile(
      resolve('src/client/theme-default/fonts/inter-roman-latin.woff2'),
      join(root, 'public/type.woff2'),
    )
    await src(
      'public/logo.svg',
      '<svg xmlns="http://www.w3.org/2000/svg"><!-- Remove --> <path d="M0 0h10v10z"/></svg>',
    )
    await src('public/a.txt', 'duplicate'.repeat(100))
    await src('public/b.txt', 'duplicate'.repeat(100))
  }
  const assets = media
    ? {
        assetPipeline: {
          images: { files: ['photo.png'], widths: [32, 128], formats: ['avif', 'webp'] },
          svg: ['logo.svg'],
          fonts: [{ file: 'type.woff2', family: 'Trial', text: 'Title' }],
          precompress: ['br', 'gzip'],
          deduplicate: true,
        },
      }
    : {}
  const config = {
    base: '/manual/',
    themeConfig: { search: { provider: 'local' } },
    router: { prefetchLinks: 'intent' },
    markdownExports: true,
    srcExclude: ['_*.md'],
    ...assets,
  }
  await src('.vizepress/config.ts', 'export default ' + JSON.stringify(config))
  await src(
    'index.md',
    '# Welcome\n\n[Open guide](./guide.md)\n\n[Vue](./demo.md)\n' +
      (media ? '\n![Photo](/photo.png)' : ''),
  )
  await src('404.md', '# Not found')
  await src(
    'guide.md',
    '# Guide\n\n<!--@include: ./_part.md-->\n\n```ts\nconst x = 1\n```',
  )
  await src('_part.md', '## Oldtoken')
  await src(
    'demo.md',
    '# Demo\n\n<Counter/>\n\n<script setup lang="ts">\nimport Counter from "./Counter.vue"\n</script>',
  )
  const component = (text: string) =>
    '<script setup lang="ts">import {ref} from "vue";const n=ref(0)</script><template><button id="increment" @click="n++">' +
    text +
    ' {{ n }}</button></template><style scoped>button {color:red}</style>'
  await src('Counter.vue', component('Count'))
  const cold = await build()
  assert.ok(cold.staticArticles >= 2)
  assert.equal(cold.workerFallback, undefined)
  if (media) {
    const html = await read('index.html')
    assert.match(html, /image\/avif/)
    assert.match(html, /image\/webp/)
    assert.match(html, /font-family:.*Trial/)
    assert.doesNotMatch(await read('logo.svg'), /Remove/)
    const variants = await readdir(join(dist, 'assets/optimized'))
    assert.equal(variants.length, 5)
    const subset = variants.find((file) => file.endsWith('.woff2'))!
    assert.ok(
      (await stat(join(dist, 'assets/optimized', subset))).size <
        (await stat(join(dist, 'type.woff2'))).size,
    )
    assert.equal(
      (await stat(join(dist, 'a.txt'))).ino,
      (await stat(join(dist, 'b.txt'))).ino,
    )
    await stat(join(dist, 'guide.html.gz'))
    await stat(join(dist, 'guide.html.br'))
  }
  const stable = await read('index.html')
  const metadata = await read('assets/chunks/metadata.js')
  assert.match(metadata, /__VD_SEARCH__/)
  const warm = await build()
  assert.equal(warm.clientBundleHits, 1)
  assert.equal(warm.serverBundleHits, 1)
  assert.ok(warm.outputReused > 0)
  await src('_part.md', '## Newtoken')
  const edit = await build()
  assert.equal(edit.serverBundleHits, 1)
  assert.equal(edit.clientBundleHits, 1)
  assert.equal(edit.independentIndexes, 1)
  assert.equal(await read('index.html'), stable)
  assert.notEqual(await read('assets/chunks/metadata.js'), metadata)
  assert.ok(edit.outputWritten < 10)
  assert.match(await read('guide.html'), /Newtoken/)
  assert.match(await read('markdown/guide.md'), /Newtoken/)
  assert.equal(edit.diskSearchHits, 3)
  await src('Counter.vue', component('Total'))
  const vue = await build()
  assert.equal(vue.serverBundleHits, undefined)
  assert.equal(vue.clientBundleHits, undefined)
  assert.match(await read('demo.html'), /Total 0/)
  await src('Counter.vue', component('Total').replace('color:red', 'color:#123456'))
  const css = await build()
  assert.equal(css.clientBundleHits, undefined)
  const styles = (await readdir(join(dist, 'assets'))).filter((f) => f.endsWith('.css'))
  const cssText = await Promise.all(styles.map((f) => read('assets/' + f)))
  assert.match(cssText.join(''), /#123456/)
  await src('spare.md', '# Temporarypage')
  await build()
  assert.match(await read('spare.html'), /Temporarypage/)
  await rename(join(root, 'spare.md'), join(root, 'moved.md'))
  await build()
  await assert.rejects(read('spare.html'), { code: 'ENOENT' })
  assert.match(await read('moved.html'), /Temporarypage/)
  await rm(join(root, 'moved.md'))
  await build()
  await assert.rejects(read('moved.html'), { code: 'ENOENT' })
  const before = await read('guide.html')
  await src('guide.md', '# Broken\n\n[Gone](./gone.md)')
  await build(true)
  assert.equal(await read('guide.html'), before)
  const server = await api.previewSite({ root, base: '/manual/', port: 0 })
  const browser = await chromium.launch()
  try {
    const addr = server.httpServer.address()
    assert.ok(addr && typeof addr !== 'string')
    const page = await browser.newPage()
    page.setDefaultTimeout(7500)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (/hydration/i.test(msg.text())) errors.push(msg.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const origin = 'http://127.0.0.1:' + addr.port
    for (const path of ['assets/chunks/metadata.js', 'hashmap.json']) {
      const response = await page.request.get(origin + '/manual/' + path)
      assert.equal(response.status(), 200)
      assert.equal(response.headers()['cache-control'], 'no-cache')
    }
    const requests: string[] = []
    page.on('request', (r) => requests.push(r.url()))
    await page.goto(origin + '/manual/')
    await page.waitForFunction(() =>
      Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
    )
    if (media) {
      const photo = page.locator('picture img')
      await photo.evaluate(async (e) => {
        if (e instanceof HTMLImageElement) await e.decode()
      })
      assert.match(
        await photo.evaluate((e) => (e as HTMLImageElement).currentSrc),
        /optimized\/.+\.(avif|webp)$/,
      )
    }
    const guide = page.getByRole('link', { name: 'Open guide' })
    assert.ok(!requests.some((s) => s.includes('/guide.md.')))
    await Promise.all([
      page.waitForRequest((r) => r.url().includes('/guide.md.')),
      guide.hover(),
    ])
    await guide.click()
    await page.locator('#newtoken').waitFor()
    await page.reload()
    await page.locator('#newtoken').waitFor()
    await page.keyboard.press('Control+k')
    await page.locator('#localsearch-input').fill('Newtoken')
    await page.locator('#localsearch-list [role=option]').first().waitFor()
    await page.keyboard.press('Escape')
    await page.goto(origin + '/manual/')
    await page.getByRole('link', { name: 'Vue', exact: true }).click()
    await page.locator('#increment').click()
    assert.equal(await page.locator('#increment').innerText(), 'Total 1')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
    await server.close()
  }
  console.log(
    'Passed mixed incremental build, custom 404, Vue edit, navigation, prefetch, search and rollback. Media enabled',
    media,
  )
} finally {
  await rm(root, { recursive: true, force: true })
}
