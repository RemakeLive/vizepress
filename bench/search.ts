import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync, existsSync, appendFileSync, statSync } from 'node:fs'
import { resolve, join, extname, sep } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { chromium, type Page } from 'playwright'
import { languages, queries } from './queries.ts'

const [
  ,
  ,
  root,
  iterations = '7',
  list = 'control,index,pagefind',
  filename = 'search.jsonl',
] = process.argv
assert.ok(root)
const lab = resolve(root)
const results = join(lab, filename)
const modes = list.split(',')
const detailed = process.argv.includes('--details')
const base = '/TikTools-app/'
const types: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
}
const cache = new Map<string, Buffer>()
let folder = ''
function compressed(file: string) {
  let bytes = cache.get(file)
  if (!bytes) {
    bytes = gzipSync(readFileSync(file), { level: 6 })
    cache.set(file, bytes)
  }
  return bytes
}
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  let file = resolve(folder, decodeURIComponent(url.pathname.slice(base.length)))
  if (!url.pathname.startsWith(base) || !file.startsWith(folder + sep)) {
    res.writeHead(404).end()
    return
  }
  if (url.pathname.endsWith('/')) file = join(file, 'index.html')
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end()
    return
  }
  const bytes = compressed(file)
  res.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Content-Encoding': 'gzip',
    'Content-Length': bytes.length,
  })
  res.end(bytes)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const address = server.address()
assert.ok(address && typeof address !== 'string')
const origin = 'http://127.0.0.1:' + address.port
const browser = await chromium.launch()
const errors: string[] = []
async function resources(page: Page) {
  return page.evaluate(() =>
    [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ]
      .map((entry) => {
        const r = entry as PerformanceResourceTiming
        return {
          path: new URL(r.name).pathname,
          bytes: r.encodedBodySize,
          raw: r.decodedBodySize,
          end: r.responseEnd,
        }
      })
      .filter((r) => r.bytes > 0),
  )
}
async function measure(
  mode: string,
  round: number,
  locale: string,
  query: string,
  expected: string,
) {
  folder = join(lab, 'snapshots', mode)
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  page.setDefaultTimeout(8500)
  if (detailed) {
    await page.addInitScript((site) => {
      if (location.origin === site && window === window.top)
        localStorage.setItem('vitepress:local-search-detailed-list', 'true')
    }, origin)
  }
  const issues: string[] = []
  await page.route('**/*', (route) => {
    const request = route.request()
    // TikTools ships a separate interactive app. The documentation fixture
    // contains the actual inline Vue examples but no iframe app server.
    if (request.isNavigationRequest() && request.frame().parentFrame())
      return route.abort()
    return new URL(request.url()).origin === origin ? route.continue() : route.abort()
  })
  page.on('pageerror', (error) => issues.push(error.message))
  page.on('console', (message) => {
    if (/hydration/i.test(message.text())) issues.push(message.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) issues.push(response.status() + ' ' + response.url())
  })
  try {
    const url = origin + base + locale + '/user/requirements.html'
    const res = await page.goto(url)
    assert.equal(res?.status(), 200)
    await page.waitForFunction(() =>
      Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
    )
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('html').getAttribute('lang'), locale)
    const links = await page
      .locator('.VPSidebar a[href]')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')))
    assert.ok(
      links.length > 10 &&
        links.every((link) => link?.startsWith('/TikTools-app/' + locale + '/')),
    )
    const initial = await resources(page)
    assert.ok(
      !initial.some((r) => /\.wasm|\.vdi|@localSearchIndex|pagefind\//.test(r.path)),
    )
    const firstBytes = initial.reduce((n, r) => n + r.bytes, 0)
    const start = await page.evaluate(
      () => performance.mark('vizedocs:benchmark').startTime,
    )
    await page.keyboard.press('Control+k')
    await page.locator('#localsearch-input').fill(query)
    const typed = await page.evaluate(() => performance.now())
    await page.waitForFunction(() =>
      document.querySelector('#localsearch-list [role=option],.no-results'),
    )
    const end = await page.evaluate(() => performance.now())
    if (detailed) {
      // Limit the first-result timer to the list, then include all requests
      // needed to actually display a preview in the transfer measurement.
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll('.excerpt')).some((node) =>
          node.textContent?.trim(),
        ),
      )
      await page.waitForLoadState('networkidle')
    }
    const after = await resources(page)
    const files = after.slice(initial.length)
    const pageRequests = files.filter((f) =>
      /\.md\.[\w-]+(?:\.lean)?\.js$/.test(f.path),
    ).length
    const previewRequests = files.filter((f) =>
      f.path.includes('@localSearchPreview'),
    ).length
    if (mode === 'vize-docs') {
      assert.equal(pageRequests, 0)
      assert.equal(previewRequests, Number(detailed))
    }
    const searchBytes = files.reduce((n, r) => n + r.bytes, 0)
    const lastResponse = Math.max(
      start,
      ...files.filter((f) => f.end <= end).map((f) => f.end),
    )
    const initMs = await page.evaluate(
      () => performance.getEntriesByName('vizedocs:index-init').at(-1)?.duration,
    )
    // CPU-only gzip proxy. Do not include this in the user-visible interval.
    const payloads = files.map((f) =>
      compressed(resolve(folder, decodeURIComponent(f.path.slice(base.length)))),
    )
    const clock = performance.now()
    for (const bytes of payloads) gunzipSync(bytes)
    const gunzipMs = performance.now() - clock
    // VitePress puts role=option on the parent list item. This fork
    // uses the link itself. Read and click the actual link in both cases.
    const items = page.locator(
      '#localsearch-list > li > a[role=option], #localsearch-list > li[role=option] > a[href]',
    )
    const hits = await items.evaluateAll((as) =>
      as.map((a) => a.getAttribute('href') ?? ''),
    )
    assert.ok(hits.every((id) => id.startsWith(base + locale + '/')))
    const rank = hits.findIndex((id) => id.endsWith('#' + expected)) + 1
    if (mode === 'index' || mode === 'both') {
      assert.equal(files.filter((f) => f.path.endsWith('.vdi')).length, 1)
      assert.equal(files.filter((f) => f.path.endsWith('.wasm')).length, 1)
    }
    let jumped = false
    if (hits.length) {
      const target = hits[Math.max(0, rank - 1)]
      await items.nth(Math.max(0, rank - 1)).click()
      await page.waitForURL(origin + target)
      await page.waitForFunction(() => {
        const heading = document.getElementById(
          decodeURIComponent(location.hash.slice(1)),
        )
        return (
          !!heading &&
          heading.getBoundingClientRect().top < innerHeight &&
          heading.getBoundingClientRect().bottom > 0
        )
      })
      jumped = true
    }
    if (round === 1) {
      await page.goto(origin + base + locale + '/developer/components/buttons.html')
      await page.waitForFunction(() =>
        Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'),
      )
      const button = page.locator('.component-example button').first()
      assert.match(await button.innerText(), /· 0/)
      await button.click()
      await page
        .locator('.component-example button', { hasText: '· 1' })
        .first()
        .waitFor()
    }
    const row = {
      detailed,
      pageRequests,
      previewRequests,
      textRequests: files.filter(
        (f) => f.path.includes('/search/') && f.path.endsWith('.json'),
      ).length,
      inlineExample: round === 1,
      ok: !issues.length,
      mode,
      round,
      locale,
      query,
      expected,
      rank,
      jumped,
      top: hits[0],
      count: hits.length,
      firstMs: Math.round(end - start),
      typedMs: Math.round(end - typed),
      afterTransferMs: Math.round(end - lastResponse),
      firstRequests: initial.length,
      firstBytes,
      searchBytes,
      initMs,
      gunzipMs,
      resources: files.map((f) => [f.path.split('/').pop(), f.bytes, f.raw]),
      issues,
    }
    appendFileSync(results, JSON.stringify(row) + '\n')
    if (issues.length) errors.push(...issues)
    console.log(mode, round, locale, rank, row.firstMs, searchBytes, issues.join(','))
  } catch (error) {
    const issue = (error as Error).message.slice(0, 250)
    appendFileSync(
      results,
      JSON.stringify({ ok: false, mode, round, locale, query, expected, issues, issue }) +
        '\n',
    )
    errors.push(issue)
    console.error(mode, locale, issue, ...issues.slice(0, 2))
  } finally {
    await page.close()
  }
}
try {
  for (let round = 1; round <= Number(iterations); round++) {
    const row = queries[(round - 1) % queries.length]
    for (const [i, locale] of languages.entries()) {
      for (const mode of (round + i) % 2 ? modes : [...modes].reverse()) {
        await measure(mode, round, locale, row[i + 1], row[0])
        if (errors.length >= 3) throw Error(errors.join('; '))
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
