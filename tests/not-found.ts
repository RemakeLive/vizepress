import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const api: typeof import('../src/index.ts') = await import(
  pathToFileURL(resolve('dist/index.js')).href
)
const browser = await chromium.launch()
try {
  for (const { base, buildBase, previewBase, transformed } of [
    { base: '/book/' },
    { base: './' },
    { base: '/', buildBase: './', previewBase: '/book/', transformed: true },
  ]) {
    for (const custom of [false, true]) {
      const root = await mkdtemp(join(tmpdir(), 'vizepress-404-'))
      try {
        await mkdir(join(root, '.vizepress'))
        await mkdir(join(root, 'node_modules'))
        await symlink(resolve('node_modules/vue'), join(root, 'node_modules/vue'), 'junction')
        await writeFile(join(root, 'package.json'), '{"type":"module"}')
        await writeFile(join(root, '.vizepress/config.ts'),
          transformed
            ? `export default { base: '${base}', transformHtml: html => html.replace('<head>', '<HEAD data-site="example > docs">') }`
            : 'export default ' + JSON.stringify({ base }))
        await writeFile(join(root, 'index.md'), '# Welcome')
        if (custom) {
          await writeFile(join(root, '404.md'),
            '# Lost page\n\n[Home](/) [Jump](#details) [Guide](/guide)\n\n## Details')
          await writeFile(join(root, 'guide.md'), '# Guide\n\n## Topic')
        }
        await api.buildSite({ root, base: buildBase })
        const server = await api.previewSite({ root, port: 0, base: previewBase })
        try {
          const address = server.httpServer.address()
          assert.ok(address && typeof address === 'object')
          const home = new URL(previewBase ?? base, 'http://127.0.0.1:' + address.port).href
          for (const javaScriptEnabled of [false, true]) {
            const page = await browser.newPage({ javaScriptEnabled })
            page.setDefaultTimeout(6000)
            const errors: string[] = []
            page.on('pageerror', error => errors.push(error.message))
            page.on('console', message => {
              if (/hydration/i.test(message.text())) errors.push(message.text())
            })
            page.on('response', response => {
              if (response.status() >= 400 && response.request().resourceType() !== 'document')
                errors.push(response.url())
            })
            const missing = home + 'nested/missing.html?from=docs&lang=en'
            const response = await page.goto(missing)
            assert.equal(response?.status(), 404)
            if (javaScriptEnabled) {
              await page.waitForFunction(() =>
                Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'))
            }
            assert.equal(page.url(), missing)
            if (custom) {
              const className = (buildBase ?? base) === './' ? '_404' : '_book_404'
              assert.ok(await page.locator('.vp-doc').evaluate(
                (doc, name) => doc.classList.contains(name), className,
              ))
            }
            assert.match(await page.locator('#app').innerText(), custom ? /Lost page/ : /PAGE NOT FOUND/)
            const link = page.getByRole('link', { name: custom ? 'Home' : 'go to home', exact: true })
            await link.click()
            await page.waitForURL(url => url.href === home || url.href === home + 'index.html')
            await page.getByRole('heading', { name: 'Welcome' }).waitFor()
            if (custom) {
              for (const url of [home + '404.html', missing]) {
                const result = await page.goto(url)
                assert.equal(result?.status(), url === missing ? 404 : 200)
                if (javaScriptEnabled) {
                  await page.waitForFunction(() =>
                    Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'))
                  await page.evaluate(() => document.body.dataset.initial = '404')
                }
                await page.getByRole('link', { name: 'Jump', exact: true }).click()
                assert.equal(page.url(), url + '#details')
                await page.getByRole('link', { name: 'Guide', exact: true }).click()
                await page.locator('#topic').waitFor()
                await page.locator('#topic a.header-anchor').click()
                assert.equal(page.url(), home + 'guide.html#topic')
                if (javaScriptEnabled) {
                  assert.equal(await page.getAttribute('body', 'data-initial'), '404')
                }
              }
            }
            assert.deepEqual(errors, [])
            await page.close()
          }
          console.log('Passed nested 404', base, custom ? 'custom' : 'default')
        } finally {
          await server.close()
        }
      } finally {
        await rm(root, { recursive: true, force: true })
      }
    }
  }
} finally {
  await browser.close()
}
