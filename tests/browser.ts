import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit, type Page } from 'playwright'
import type axe from 'axe-core'
import { markdownPages } from '../examples/showcase/.vizepress/markdown-index.ts'

declare global {
  interface Window {
    axe?: typeof axe
  }
}

const { devSite, previewSite }: typeof import('../src/index.ts') = await import(
  pathToFileURL(resolve('dist/index.js')).href
)
const browsers = [chromium, firefox, webkit]
const names = process.argv.slice(2)
const selected = names.length
  ? browsers.filter((b) => names.includes(b.name()))
  : browsers
assert.ok(
  !names.length || selected.length === names.length,
  'Select chromium, firefox or webkit',
)
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

async function audit(page: Page, stage: string) {
  await page.addScriptTag({ path: axePath })
  const violations = await page.evaluate(async () => {
    if (!window.axe) throw Error('Axe did not load')
    const { violations } = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.slice(0, 3).map((node) => node.target),
      count: nodes.length,
    }))
  })
  assert.deepEqual(
    violations,
    [],
    stage + ' accessibility failures ' + JSON.stringify(violations),
  )
}

async function open(page: Page, url: string) {
  const response = await page.goto(url)
  assert.equal(response?.status(), 200)
  await page.waitForFunction(() =>
    Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
  )
  await page.evaluate(async () => {
    await document.fonts.ready
  })
}

async function keyboard(page: Page, url: string) {
  await open(page, url)
  await page.keyboard.press('Tab')
  await page.locator('.VPSkipLink:focus').waitFor()
  await page.keyboard.press('Enter')
  await page.locator('#VPContent:focus').waitFor()
  await audit(page, 'Home')
  const trigger = page.locator('#local-search button:visible').first()
  const requests: string[] = []
  const track = (r: import('playwright').Request) => requests.push(r.url())
  page.on('request', track)
  await trigger.focus()
  await page.keyboard.press('Enter')
  const input = page.locator('#localsearch-input')
  const options = page.getByRole('option')
  await page.locator('dialog:modal #localsearch-input:focus').waitFor()
  // This query returns multiple results, so an accidental move is observable.
  await input.fill('guide')
  await options.nth(1).waitFor()
  const selected = () => input.getAttribute('aria-activedescendant')
  const first = await selected()
  assert.equal(first, 'localsearch-item-0')
  for (const key of ['ArrowDown', 'ArrowUp', 'Enter', 'Escape']) {
    const handled = await input.evaluate((el, key) => {
      const event = new KeyboardEvent('keydown', {
        key, bubbles: true, cancelable: true, isComposing: true,
      })
      return !el.dispatchEvent(event)
    }, key)
    assert.equal(handled, false, key + ' must not interrupt composition')
    assert.equal(await selected(), first)
  }
  assert.equal(await input.evaluate(el => {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter', keyCode: 229, bubbles: true, cancelable: true,
    })
    return !el.dispatchEvent(event)
  }), false, 'key code 229 must not select a result')
  const layout = page.locator('.toggle-layout-button')
  await layout.focus()
  await page.keyboard.press('ArrowDown')
  assert.equal(await selected(), first, 'arrows on the layout toggle must not move selection')
  assert.ok(await layout.evaluate(el => document.activeElement === el))
  await input.focus()
  await page.keyboard.press('ArrowDown')
  assert.equal(await selected(), 'localsearch-item-1')
  await page.keyboard.press('ArrowUp')
  assert.equal(await selected(), first)
  requests.length = 0
  await input.fill('numeric')
  await options.first().waitFor()
  assert.ok(
    !requests.some(
      (url) => url.includes('@localSearchPreview') || url.includes('/assets/search/'),
    ),
  )
  await layout.click()
  await page.locator('.excerpt mark', { hasText: 'numeric' }).first().waitFor()
  assert.equal(requests.filter((url) => url.includes('@localSearchPreview')).length, 1)
  assert.equal(
    requests.filter((url) => url.includes('/assets/search/') && url.endsWith('.json'))
      .length,
    1,
  )
  assert.deepEqual(
    requests.filter((url) => /\.md\.[\w-]+(?:\.lean)?\.js/.test(url)),
    [],
  )
  page.off('request', track)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Escape')
  await page.locator('dialog:modal').waitFor({ state: 'detached' })
  assert.ok(await trigger.evaluate((el) => document.activeElement === el))

  await page.keyboard.press('Control+k')
  await page.locator('#localsearch-input:focus').waitFor()
  await page.keyboard.type('slots')
  await page.locator('#localsearch-list [role=option]').first().waitFor()
  await audit(page, 'Search')
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/guide\/vue(?:#.*)?$/)
  const increment = page.getByRole('button', { name: 'Add one' })
  await increment.focus()
  await page.keyboard.press('Space')
  await page.getByText('Count: 4').waitFor()
  await open(page, url + 'guide/vue')
  await page.getByText('Count: 3').waitFor()
  await page.locator('.VPNavBarAppearance button').focus()
  await page.keyboard.press('Enter')
  await page.locator('html.dark').waitFor()
  await audit(page, 'Dark article')
  await page.setViewportSize({ width: 390, height: 820 })
  const menu = page.locator('.VPNavBarHamburger')
  await menu.focus()
  await page.keyboard.press('Enter')
  await page.locator('.VPNavScreen').waitFor()
  await audit(page, 'Mobile menu')
  await page.keyboard.press('Escape')
  await page.locator('.VPNavScreen').waitFor({ state: 'hidden' })
  assert.ok(await menu.evaluate((el) => el === document.activeElement))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}

// The home page is driven by frontmatter. The Vue article mixes static
// prose with a live component, so it needs both forms of its page module.
const assets = resolve('examples/showcase/.vizepress/dist/assets')
const files = await readdir(assets)
assert.ok(files.some((file) => /^index\.md\.[\w-]+\.js$/.test(file)))
assert.ok(!files.some((file) => /^index\.md\..*\.lean\.js$/.test(file)))
assert.ok(files.some((file) => /^guide_vue\.md\..*\.lean\.js$/.test(file)))
for (const file of files.filter((file) => file.endsWith('.lean.js'))) {
  const lean = await readFile(resolve(assets, file))
  const full = await readFile(resolve(assets, file.replace(/\.lean\.js$/, '.js')))
  assert.ok(lean.length < full.length, file)
  assert.ok(!lean.includes('__VD_BLOCK_') && !full.includes('__VD_BLOCK_'), file)
}

const root = resolve('examples/showcase')
const base = process.env.VIZEPRESS_BASE ?? '/'

async function markdownDownloads(site: string) {
  const index = new URL('llms.md', site)
  const response = await fetch(index)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /^text\/markdown/)
  const links = [...(await response.text()).matchAll(/^- \[([^\]]+)\]\(([^)]+)\)/gm)]
  assert.equal(links.length, 6)
  const files = new Map(
    markdownPages.map((page) => [site + 'markdown/' + page.file, page]),
  )
  for (const [, label, href] of links) {
    const url = new URL(href!, index)
    const entry = files.get(url.href)
    assert.ok(entry, url.href)
    assert.equal(label, entry.title)
    files.delete(url.href)
    const download = await fetch(url)
    assert.equal(download.status, 200, entry.file)
    assert.match(download.headers.get('content-type') ?? '', /^text\/markdown/, entry.file)
    assert.equal(
      await download.text(),
      await readFile(resolve(root, entry.file), 'utf8'),
      entry.file,
    )
  }
  assert.equal(files.size, 0)
}

async function scrollTable(page: Page, site: string) {
  for (const zoom of [1, 2]) {
    await page.setViewportSize({ width: 320 * zoom, height: 640 })
    await open(page, site + 'reference')
    await page.addStyleTag({ content: `html { zoom: ${zoom} }` })
    const table = page.locator('.vp-doc table').last()
    await table.focus()
    assert.ok(await table.evaluate((el) => el.scrollWidth > el.clientWidth))
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => (document.activeElement?.scrollLeft ?? 0) > 0)
    assert.ok(await table.evaluate((el) => el.scrollLeft > 0))
  }
}

const dev = await devSite({ root, port: 0 })
try {
  const address = dev.httpServer?.address()
  assert.ok(address && typeof address !== 'string')
  await markdownDownloads('http://127.0.0.1:' + address.port + base)
} finally {
  await dev.close()
}

const server = await previewSite({ root, port: 0 })
try {
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = 'http://127.0.0.1:' + address.port
  await markdownDownloads(origin + base)
  for (const engine of selected) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({
        colorScheme: 'light',
        reducedMotion: 'reduce',
        viewport: { width: 1400, height: 900 },
      })
      const errors: string[] = []
      page.setDefaultTimeout(8000)
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url())
        if (url.origin === origin) return route.continue()
        errors.push(url.href)
        return route.abort()
      })
      page.on('response', (response) => {
        if (response.status() >= 400 && response.url().includes('.md.'))
          errors.push(response.url())
      })
      page.on('pageerror', (err) => errors.push(err.message))
      page.on('console', (message) => {
        if (/hydration/i.test(message.text())) errors.push(message.text())
      })
      await keyboard(page, origin + base)
      await scrollTable(page, origin + base)
      assert.deepEqual(errors, [])

      // The exports specimen must stay on the manually selected file even
      // when motion is allowed and focus/pointer leave the widget.
      const motion = await browser.newPage({
        colorScheme: 'light',
        reducedMotion: 'no-preference',
        viewport: { width: 1400, height: 900 },
      })
      try {
        await open(motion, origin + (process.env.VIZEPRESS_BASE ?? '/'))
        const specimen = motion.locator('.SpecimenExports')
        const tab = specimen.getByRole('tab', { name: 'search.json' })
        await tab.click()
        await specimen.evaluate((el) => {
          const active = document.activeElement
          if (active instanceof HTMLElement) active.blur()
          el.dispatchEvent(new MouseEvent('mouseleave'))
        })
        await motion.waitForTimeout(5500)
        assert.equal(
          await specimen.locator('.SpecimenExports-name').textContent(),
          'search.json',
        )
        assert.equal(await tab.getAttribute('aria-selected'), 'true')
      } finally {
        await motion.close()
      }
      console.log(
        'Passed keyboard, accessibility and hydration checks in',
        engine.name(),
        browser.version(),
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
