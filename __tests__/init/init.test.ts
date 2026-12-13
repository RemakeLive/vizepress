import { readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'

import getPort from 'get-port'
import { nanoid } from 'nanoid'
import { chromium } from 'playwright'
import { createServer, scaffold, ScaffoldThemeType } from '@remakelive/vizepress'

const tempDir = fileURLToPath(new URL('./.temp', import.meta.url))
const getTempRoot = () => path.join(tempDir, nanoid())

const browser = await chromium.launch({
  headless: !process.env.DEBUG,
  args: process.env.CI
    ? ['--no-sandbox', '--disable-setuid-sandbox']
    : undefined
})

const page = await browser.newPage()

const themes = [
  ScaffoldThemeType.Default,
  ScaffoldThemeType.DefaultCustom,
  ScaffoldThemeType.Custom
]
afterAll(async () => {
  await page.close()
  await browser.close()
  await rm(tempDir, { recursive: true, force: true })
})

test.each(themes)('init %s with TypeScript', async (theme) => {
  const root = getTempRoot()
  await rm(root, { recursive: true, force: true })
  await scaffold({ root, theme, injectNpmScripts: false })
  const config = await readFile(path.join(root, '.vizepress/config.ts'), 'utf8')
  expect(config).toContain("from '@remakelive/vizepress'")

  const port = await getPort()
  const server = await createServer(root, { port })
  await server.listen()

  async function goto(path: string) {
    await page.goto(`http://localhost:${port}${path}`)
    await page.waitForSelector('#app div')
  }

  try {
    await goto('/')
    expect(await page.textContent('h1')).toMatch('My Awesome Project')

    await page.click('a[href="/markdown-examples.html"]')
    await page.waitForFunction('document.querySelector("pre code")')
    expect(await page.textContent('h1')).toMatch('Markdown Extension Examples')

    await goto('/')
    expect(await page.textContent('h1')).toMatch('My Awesome Project')

    await page.click('a[href="/api-examples.html"]')
    await page.waitForFunction('document.querySelector("pre code")')
    expect(await page.textContent('h1')).toMatch('Runtime API Examples')

    // teardown
  } finally {
    await server.close()
  }
})
