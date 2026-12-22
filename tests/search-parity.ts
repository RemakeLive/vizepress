import { highlightText } from '../src/client/theme-default/support/search-preview.ts'
import assert from 'node:assert/strict'
import {
  mkdtemp,
  symlink,
  mkdir,
  writeFile,
  readFile,
  rm,
  rename,
  readdir,
} from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, type Browser } from 'playwright'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { connect } from '../src/client/theme-default/support/native-search.ts'

const root = await mkdtemp(join(tmpdir(), 'search-parity-'))
const dist = resolve('dist')
const run = (env: NodeJS.ProcessEnv) => {
  const result = spawnSync(process.execPath, [join(dist, 'cli.js'), 'build', root], {
    env,
    encoding: 'utf8',
  })
  if (result.status !== 0) throw Error(result.stderr + result.stdout)
}
const write = (file: string, body: string) => writeFile(join(root, file), body)
const index = '# Root {#root}\n\n<!--@include: ./_piece.md-->\n'
const config = `export default {
  srcExclude: ['_*.md'],
  markdownExports: true,
  themeConfig:{search:{provider:'local'}},
  vite:{plugins:[{name:'ordered',enforce:'pre' as const,
    transform(src:string,id:string){ if(id.endsWith('/a.md'))return src.replace('uncompiled','transformedtoken') }}]}
}`
const env: NodeJS.ProcessEnv = {
  ...process.env,
  VIZEDOCS_PROFILE: join(root, 'timings.json'),
  VIZEDOCS_RECORDS: join(root, 'rows.json'),
}
const output = join(root, '.vizepress/dist')
const records = () => readFile(join(root, 'rows.json'), 'utf8')
const profile = async () =>
  (
    JSON.parse(await readFile(join(root, 'timings.json'), 'utf8')) as {
      counters: Record<string, number>
    }
  ).counters
let browser: Browser | undefined
try {
  const cli: typeof import('../src/index.ts') = await import(
    pathToFileURL(join(dist, 'index.js')).href
  )
  await symlink(resolve('node_modules'), join(root, 'node_modules'), 'dir')
  await mkdir(join(root, '.vizepress'))
  await write('package.json', JSON.stringify({ type: 'module' }))
  await write('.vizepress/config.ts', config)
  await write('index.md', index)
  await write('a.md', '# Main {#main}\n\nuncompiled\n')
  await write(
    'private.md',
    '---\nsearch: false\n---\n# Suppressed {#hidden}\n\nprivatetoken',
  )
  const late = '😀'.repeat(300) + ' Préférences ' + '後'.repeat(300)
  await write('_piece.md', '## Initial {#initial}\n\noldtoken\n\n' + late + '\n')
  if (!process.argv.includes('--dev-only')) {
    run({ ...env, VIZEDOCS_NATIVE: 'control' })
    const control = await records()
    assert.match(control, /transformedtoken/)
    assert.match(control, /oldtoken/)
    assert.doesNotMatch(control, /uncompiled|privatetoken/)
    const counts = await profile()
    assert.equal(counts.markdownCalls, 3)
    assert.equal(counts.markdownCacheHits, 3)
    assert.equal(counts.searchCalls, 1)
    assert.equal(counts.sharedSearchPages, 3)
    assert.match(await readFile(join(output, 'markdown/index.md'), 'utf8'), /oldtoken/)
    assert.doesNotMatch(await readFile(join(output, 'llms.md'), 'utf8'), /Suppressed/)
    run({ ...env, VIZEDOCS_NATIVE: 'both', VIZEDOCS_ADDON: join(root, 'missing.node') })
    assert.equal(await records(), control)
    assert.ok((await profile()).addonUnavailable)
    assert.ok(
      !(await readdir(output, { recursive: true })).some((f) =>
        /\.(node|wasm|vdi)$/.test(f),
      ),
    )
    // A loaded binding can also reject a batch. Every queued page must still render.
    await write(
      'failing-addon.cjs',
      `module.exports = {
        buildIndexes() {},
        echoBatch(input) { return input },
        renderBatch() { throw Error('Render failed') }
      }`,
    )
    run({
      ...env,
      VIZEDOCS_NATIVE: 'markdown',
      VIZEDOCS_ADDON: join(root, 'failing-addon.cjs'),
    })
    const fallback = await profile()
    assert.ok(fallback.markdownBatchErrors > 0)
    assert.equal(fallback.typescriptPages, counts.markdownCalls)
    assert.equal(await records(), control)
    if (process.argv.includes('--native')) {
      const native = {
        ...env,
        VIZEDOCS_NATIVE: 'markdown',
        VIZEDOCS_ADDON: resolve('target/release/docs.node'),
        VIZEDOCS_WASM: resolve('target/wasm32-unknown-unknown/wasm/docs_query.wasm'),
      }
      run(native)
      assert.equal((await profile()).nativePages, 2)
      assert.equal(await records(), control)
      run({ ...native, VIZEDOCS_NATIVE: 'index' })
      assert.equal(await records(), control)
      // Exercise the emitted index with the client, using the same fixtures as live search.
      const files = await readdir(output, { recursive: true })
      async function asset(extension: string) {
        const file = files.find((name) => name.endsWith(extension))
        assert.ok(file, 'Missing search asset ' + extension)
        const data = await readFile(join(output, file), 'base64')
        return 'data:application/octet-stream;base64,' + data
      }
      const engine = await connect(
        { wasm: await asset('.wasm'), index: await asset('.vdi') },
        pathToFileURL(output).href,
      )
      assert.deepEqual((await engine.query('oldtoken')).map((hit) => hit.id), [
        '/#initial',
      ])
      const [deep] = await engine.query('preferences')
      assert.deepEqual(
        deep?.fragments?.filter((part) => part.marked),
        highlightText(late, ['preferences'], 128).filter((part) => part.marked),
      )
      assert.deepEqual(await engine.query('privatetoken'), [])
    }
    const current = await readFile(join(output, 'index.html'))
    await write('a.md', '# Broken\n\n[missing](./missing.md)')
    assert.throws(() => run(env), /dead link/)
    assert.deepEqual(await readFile(join(output, 'index.html')), current)
  }
  await write('a.md', '# Main {#main}\n\neditme\n')
  await symlink('generated.txt', join(root, 'example.txt'), 'file')
  await write('index.md', index + '\n```txt\n<!-- @include: ./example.txt -->\n```\n')
  const dev = await cli.devSite({ root, port: 0 })
  try {
    const address = dev.httpServer?.address()
    assert.ok(address && typeof address !== 'string')
    const origin = 'http://127.0.0.1:' + address.port
    browser = await chromium.launch()
    const page = await browser.newPage()
    page.setDefaultTimeout(6500)
    if (process.env.DEBUG) {
      page.on('console', (msg) => console.log(msg.text().slice(0, 140)))
      page.on('response', (r) => {
        if (r.url().includes('localSearchIndex')) console.log(r.url())
      })
    }
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
    )
    await page.goto(origin + '/')
    await page.locator('#initial').waitFor()
    const example = page.locator('.vp-doc pre')
    await example.filter({ hasText: '@include: ./example.txt' }).waitFor()
    await write('generated.txt', 'Ready for display')
    await example.filter({ hasText: 'Ready for display' }).waitFor()
    await page.keyboard.press('Control+k')
    const input = page.locator('#localsearch-input')
    const result = page.locator('#localsearch-list a[role=option]')
    async function found(q: string, href: string) {
      await input.fill(q)
      await page.locator('#localsearch-list a[href="' + href + '"]').waitFor()
      assert.equal(await result.count(), 1)
    }
    async function missing(q: string) {
      await input.fill(q)
      await page.locator('.no-results', { hasText: q }).waitFor()
      assert.equal(await result.count(), 0)
    }
    await found('oldtoken', '/#initial')
    await write('_piece.md', '## Revised {#revised}\n\nnewtoken\n')
    await found('newtoken', '/#revised')
    await missing('oldtoken')
    await write('a.md', '# Changed {#changed}\n\nchangedtoken\n')
    await found('changedtoken', '/a.html#changed')
    await missing('editme')
    await rename(join(root, 'a.md'), join(root, 'b.md'))
    await found('changedtoken', '/b.html#changed')
    await rm(join(root, 'b.md'))
    await missing('changedtoken')
    await write('c.md', '# Created {#created}\n\ncreatedtoken\n')
    await found('createdtoken', '/c.html#created')
    await write('c.md', '---\nsearch: false\n---\n# Created {#created}\n\ncreatedtoken')
    await missing('createdtoken')
    await missing('privatetoken')
    // The modal is unmounted when closed. Reopening must use the latest
    // locale loader even if it changed while no search box was mounted.
    await page.keyboard.press('Escape')
    await input.waitFor({ state: 'hidden' })
    await write('index.md', '# Updated {#updated}\n\nreopentoken')
    await page.locator('#updated').waitFor()
    await page.keyboard.press('Control+k')
    await found('reopentoken', '/#updated')
    await missing('newtoken')
  } finally {
    await dev.close()
  }
  console.log(
    'Passed cache, plugin ordering, exclusions, fallback, rollback and live index changes',
  )
} finally {
  try {
    await browser?.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
