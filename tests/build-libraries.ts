// Use the compiled package and actual worker entry from a disposable consumer.
import assert from 'node:assert/strict'
import {
  mkdtemp,
  readFile,
  readdir,
  writeFile,
  symlink,
  rm,
  mkdir,
  rename,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { chromium } from 'playwright'

const base = await mkdtemp(join(tmpdir(), 'five-libraries-'))
const output = join(base, '.vizepress/dist')
const profile = join(base, 'counts.json')
const records = join(base, 'records.json')
const addon = resolve('target/release/docs.node')
const write = (file: string, text: string) => writeFile(join(base, file), text)
const read = (file: string) => readFile(join(output, file), 'utf8')
const build = async (
  options: { missing?: boolean; fail?: boolean; off?: boolean } = {},
): Promise<Record<string, number>> => {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    VIZEDOCS_PROFILE: profile,
    VIZEDOCS_RECORDS: records,
  }
  for (const key of ['CACHE', 'WORKERS', 'STATIC', 'SEARCH', 'ADDON', 'NATIVE'])
    delete env['VIZEDOCS_' + key]
  if (!options.off)
    Object.assign(env, {
      VIZEDOCS_WORKERS: '2',
      VIZEDOCS_CACHE: 'test',
      VIZEDOCS_SEARCH: 'gzip',
      VIZEDOCS_STATIC: 'dictionary',
      VIZEDOCS_ADDON: options.missing ? join(base, 'missing.node') : addon,
    })
  const run = spawnSync(process.execPath, [resolve('dist/cli.js'), 'build', base], {
    env,
    encoding: 'utf8',
  })
  if (options.fail) {
    assert.notEqual(run.status, 0)
    assert.match(run.stderr + run.stdout, /dead link/)
    return {}
  }
  assert.equal(run.status, 0, run.stderr + run.stdout)
  const result = JSON.parse(await readFile(profile, 'utf8')) as {
    counters: Record<string, number>
  }
  assert.ok(!result.counters.workerFallback && !result.counters.cacheSaveFailed)
  return result.counters
}
const config = `export default {
  srcExclude:['_*.md'], markdownExports:true,
  themeConfig:{search:{provider:'local',options:{detailedView:true}}}
}`
const paragraphs = Array.from(
  { length: 200 },
  (_, i) => '**Highlighted** 繁體 é ñ $& ' + i + ' plain content <code>foo</code>',
).join('\n\n')
const api: typeof import('../src/index.ts') = await import(
  pathToFileURL(resolve('dist/index.js')).href
)
const { renderPool }: typeof import('../src/libraries/docs-ssr.ts') = await import(
  pathToFileURL(resolve('dist/libraries/docs-ssr.js')).href
)
try {
  await symlink(resolve('node_modules'), join(base, 'node_modules'), 'dir')
  await mkdir(join(base, '.vizepress'))
  await write('package.json', '{"type":"module"}')
  await write('.vizepress/config.ts', config)
  await write('index.md', '# Home\n\n[Go to guide](./guide.md)')
  await write('guide.md', '# Guide\n\n<!--@include: ./_wrapper.md-->\n\n' + paragraphs)
  await write('_wrapper.md', '<!--@include: ./_child.md-->')
  await write('_child.md', '## Context\n\nOldtoken')
  await write('hidden.md', '---\nsearch: false\n---\n# Hidden\n\nSuppressedtoken')
  const fallback = renderPool(join(base, 'missing.ts'), 2, async (route) => ({
    content: route,
    vpIcons: new Set<string>(),
  }))
  try {
    const values = await Promise.all(
      Array.from({ length: 13 }, (_, i) => fallback.render('/' + i)),
    )
    assert.equal(values[12].content, '/12')
    assert.ok(fallback.degraded)
  } finally {
    await fallback.close()
  }
  await build({ off: true })
  const control = await readFile(records, 'utf8')
  const article = await read('markdown/guide.md')
  assert.doesNotMatch(control, /Suppressedtoken/)
  assert.match(control, /Oldtoken/)
  await build()
  assert.equal(await readFile(records, 'utf8'), control)
  const warm: Record<string, number> = await build()
  for (const key of [
    'diskMarkdownHits',
    'preparedHits',
    'diskSearchHits',
    'ssrCacheHits',
  ])
    assert.equal(warm[key], 3, key)
  assert.equal(await read('markdown/guide.md'), article)
  const assets = await readdir(join(output, 'assets'))
  const guide = assets.find((name) => /^guide\.md\.[\w-]+\.js$/.test(name))
  assert.ok(guide)
  assert.ok((await read('assets/' + guide)).includes('charCodeAt(1)-48'))
  const browser = await chromium.launch()
  try {
    const server = await api.previewSite({ root: base, port: 0 })
    try {
      const address = server.httpServer.address()
      assert.ok(address && typeof address !== 'string')
      const origin = 'http://127.0.0.1:' + address.port
      const page = await browser.newPage()
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(origin + '/')
      await page.waitForFunction(() =>
        Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
      )
      await page.getByText('Go to guide').first().click()
      await page.locator('main strong').first().waitFor()
      assert.equal(await page.locator('main strong').count(), 200)
      assert.match(await page.locator('main').innerText(), /繁體 é ñ \$& 199/)
      const text = await page.locator('main').textContent()
      await page.reload()
      await page.waitForFunction(() =>
        Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
      )
      assert.equal(await page.locator('main').textContent(), text)
      await page.keyboard.press('Control+k')
      await page.locator('#localsearch-input').fill('Oldtoken')
      await page.locator('.excerpt mark').first().waitFor()
      assert.deepEqual(errors, [])
    } finally {
      await server.close()
    }
  } finally {
    await browser.close()
  }
  await write('_child.md', '## Context\n\nNewtoken')
  const edit: Record<string, number> = await build()
  assert.equal(edit.diskMarkdownHits, 2)
  assert.equal(edit.ssrCacheHits, 2)
  assert.match(await read('guide.html'), /Newtoken/)
  assert.match(await read('markdown/guide.md'), /Newtoken/)
  assert.doesNotMatch(await readFile(records, 'utf8'), /Oldtoken/)
  const stable = await read('index.html')
  await write('index.md', '# Broken\n\n[bad](./absent.md)')
  await build({ fail: true })
  assert.equal(await read('index.html'), stable)
  await rename(join(base, 'guide.md'), join(base, 'moved.md'))
  await write('index.md', '# Home\n\n[Go to guide](./moved.md)')
  await rm(join(base, 'hidden.md'))
  await build({ missing: true })
  assert.match(await readFile(records, 'utf8'), /moved.html/)
  assert.doesNotMatch(await readFile(records, 'utf8'), /guide.html/)
  await assert.rejects(read('guide.html'))
  await assert.rejects(read('hidden.html'))
  await write(
    '.vizepress/config.ts',
    config.replace('export default {', "export default { title:'New site',"),
  )
  const changed: Record<string, number> = await build()
  assert.equal(changed.diskMarkdownHits, undefined)
  assert.match(await read('index.html'), /New site/)
  console.log(
    'Passed workers, warm cache, nested includes, navigation, search, exports, rollback and missing addon',
  )
} finally {
  await rm(base, { recursive: true, force: true })
}
