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
  for (const base of ['/book/', './']) {
    for (const custom of [false, true]) {
      const root = await mkdtemp(join(tmpdir(), 'vizepress-404-'))
      try {
        await mkdir(join(root, '.vizepress'))
        await mkdir(join(root, 'node_modules'))
        await symlink(resolve('node_modules/vue'), join(root, 'node_modules/vue'), 'dir')
        await writeFile(join(root, 'package.json'), '{"type":"module"}')
        await writeFile(join(root, '.vizepress/config.ts'),
          'export default ' + JSON.stringify({ base }))
        await writeFile(join(root, 'index.md'), '# Welcome')
        if (custom) await writeFile(join(root, '404.md'), '# Lost page\n\n[Home](/)')
        await api.buildSite({ root })
        const server = await api.previewSite({ root, port: 0 })
        try {
          const address = server.httpServer.address()
          assert.ok(address && typeof address === 'object')
          const home = new URL(base, 'http://127.0.0.1:' + address.port).href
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
            const missing = home + 'nested/missing.html?from=docs'
            const response = await page.goto(missing)
            assert.equal(response?.status(), 404)
            if (javaScriptEnabled) {
              await page.waitForFunction(() =>
                Object.hasOwn(document.querySelector('#app') ?? {}, '__vue_app__'))
            }
            assert.equal(page.url(), missing)
            assert.match(await page.locator('#app').innerText(), custom ? /Lost page/ : /PAGE NOT FOUND/)
            const link = page.getByRole('link', { name: custom ? 'Home' : 'go to home', exact: true })
            await link.click()
            await page.waitForURL(url => url.href === home || url.href === home + 'index.html')
            await page.getByRole('heading', { name: 'Welcome' }).waitFor()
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
