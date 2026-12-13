import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit, type Page } from 'playwright'

const { previewSite }: typeof import('../src/index.ts') = await import(
  pathToFileURL(resolve('dist/index.js')).href
)

const [, , kind, root, ...engines] = process.argv
assert.ok(
  root && (kind === 'carousel' || kind === 'reference'),
  'Use node tests/pilot.ts <carousel|reference> <project-root> [chromium firefox webkit]',
)
const browsers = [chromium, firefox, webkit].filter(
  (b) => !engines.length || engines.includes(b.name()),
)
assert.ok(browsers.length && (!engines.length || browsers.length === engines.length))

async function visit(page: Page, url: string) {
  const res = await page.goto(url)
  assert.equal(res?.status(), 200, url)
  await page.waitForFunction(() =>
    Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
  )
}

async function reference(page: Page, origin: string) {
  for (const locale of ['', 'es/', 'fa/', 'ko/', 'pt/', 'ru/', 'zh/']) {
    await visit(page, origin + '/' + locale)
    await page.locator('.VPHome h1').first().waitFor()
    if (locale === 'fa/')
      assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
  }
}

async function carousel(page: Page, origin: string) {
  await visit(page, origin + '/')
  const active = '.carousel__slide--active:not(.carousel__slide--clone) .title'
  const title = await page.locator(active).first().innerText()
  await page.locator('.carousel__next').click()
  await page.waitForFunction(
    ([selector, before]) => {
      const element = document.querySelector(selector)
      return element && element.textContent?.trim() !== before
    },
    [active, title],
    { timeout: 3000 },
  )
  await page.locator('.VPHero a[href$="getting-started.html"]').click()
  await page.waitForURL(origin + '/getting-started.html')
  await page.goto('about:blank')
  await visit(page, origin + '/getting-started.html#installation')
  await page.locator('main h2#installation').waitFor()
  await page.keyboard.press('Control+k')
  await page.locator('#localsearch-input').fill('pagination')
  const link = page
    .locator('#localsearch-list a[href*="/components/pagination.html"]')
    .first()
  await link.click()
  await page.waitForURL(/\/components\/pagination\.html/)
  await page.locator('main h1', { hasText: 'Pagination Component' }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.VPNavBarHamburger').click()
  await page.locator('.VPNavScreen').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.VPNavScreen').waitFor({ state: 'hidden' })
  assert.equal((await fetch(origin + '/missing-page')).status, 404)
  const plain = await page.context().browser()?.newPage({ javaScriptEnabled: false })
  assert.ok(plain)
  try {
    await plain.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    )
    await plain.goto(origin + '/getting-started.html')
    assert.match(await plain.locator('main').innerText(), /Installation/)
  } finally {
    await plain.close()
  }
}

const server = await previewSite({ root: resolve(root), port: 0 })
try {
  const address = server.httpServer.address()
  assert.ok(address && typeof address !== 'string')
  const origin = 'http://127.0.0.1:' + address.port
  for (const engine of browsers) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        serviceWorkers: 'block',
      })
      const errors: string[] = []
      page.setDefaultTimeout(8000)
      await page.route('**/*', (route) =>
        new URL(route.request().url()).origin === origin
          ? route.continue()
          : route.abort(),
      )
      page.on('pageerror', (err) => errors.push(page.url() + ' ' + err.message))
      page.on('console', (msg) => {
        if (/hydration/i.test(msg.text())) errors.push(page.url() + ' ' + msg.text())
      })
      await (kind === 'reference' ? reference : carousel)(page, origin)
      assert.deepEqual(errors, [])
      console.log('Passed', kind, engine.name(), browser.version())
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
