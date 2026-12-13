import assert from 'node:assert/strict'
import {
  appendFileSync,
  readFileSync,
  symlinkSync,
  rmSync,
  writeFileSync,
  lstatSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { chromium } from 'playwright'
import { performance } from 'node:perf_hooks'

const [, , directory, limit = '7', selected, number] = process.argv
const lab = resolve(directory)
const site = join(lab, 'site')
assert.equal(readFileSync(join(site, 'node_modules/.vizedocs-lab'), 'utf8'), 'disposable')
const alias = join(site, 'node_modules/vitepress')
const file = join(site, 'docs/content/en/user/requirements.md')
const output = join(lab, 'edits.jsonl')
const modes = ['original', 'control', 'markdown', 'index', 'both']
if (!selected) {
  for (let round = 1; round <= Number(limit); round++) {
    for (const mode of round % 2 ? modes : [...modes].reverse()) {
      const existing = (() => {
        try {
          return readFileSync(output, 'utf8')
        } catch {
          return ''
        }
      })()
      if (
        existing
          .split('\n')
          .some(
            (line) =>
              line.includes('"mode":"' + mode + '"') &&
              line.includes('"round":' + round + ',') &&
              line.includes('"ok":true'),
          )
      )
        continue
      const result = spawnSync(
        process.execPath,
        [import.meta.filename, lab, limit, mode, String(round)],
        { stdio: 'inherit' },
      )
      if (result.status !== 0) throw Error('Edit failed')
    }
  }
} else {
  const mode = selected,
    round = Number(number)
  const runtime = mode === 'original' ? join(lab, 'original') : process.cwd()
  assert.ok(lstatSync(alias).isSymbolicLink())
  rmSync(alias)
  symlinkSync(runtime, alias, 'dir')
  process.env.VIZEDOCS_NATIVE = mode
  process.env.VIZEDOCS_ADDON = resolve('target/release/docs.node')
  const cli: typeof import('../src/index.ts') = await import(
    pathToFileURL(join(runtime, 'dist/index.js')).href
  )
  process.chdir(site)
  const original = readFileSync(file, 'utf8')
  const dev = await cli.devSite({ root: join(site, 'docs'), port: 0 })
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const address = dev.httpServer?.address()
    assert.ok(address && typeof address !== 'string')
    const origin = 'http://127.0.0.1:' + address.port
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
    )
    await page.goto(origin + '/TikTools-app/en/user/requirements.html')
    await page.waitForFunction(() =>
      Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
    )
    await page.keyboard.press('Control+k')
    await page.locator('#localsearch-input').fill('requirements')
    await page.locator('#localsearch-list a').first().waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#localsearch-input').waitFor({ state: 'hidden' })
    const token = 'trialeditmark' + round
    const start = performance.now()
    writeFileSync(file, original + '\n' + token + '\n')
    await page.waitForFunction(
      (t) => document.querySelector('main')?.textContent?.includes(t),
      token,
    )
    const visibleMs = performance.now() - start
    await page.keyboard.press('Control+k')
    await page.locator('#localsearch-input').fill(token)
    const refreshed = await page
      .locator('#localsearch-list a[href*="requirements.html#operational-details"]')
      .first()
      .waitFor({ timeout: 3000 })
      .then(
        () => true,
        () => false,
      )
    assert.ok(refreshed || mode === 'original', 'Search did not reflect the edit')
    const row = {
      mode,
      round,
      ok: true,
      visibleMs,
      searchMs: refreshed ? performance.now() - start : null,
      peakKiB: process.resourceUsage().maxRSS,
    }
    appendFileSync(output, JSON.stringify(row) + '\n')
    console.log(JSON.stringify(row))
  } catch (e) {
    appendFileSync(
      output,
      JSON.stringify({
        mode,
        round,
        ok: false,
        reason: (e as Error).message.slice(0, 160),
      }) + '\n',
    )
    throw e
  } finally {
    await browser.close()
    await dev.close()
    writeFileSync(file, original)
  }
}
