import { createMarkdownRenderer } from '../src/anchors.ts'
import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { readSite, route } from '../src/content.ts'

async function site(t: TestContext, source: string) {
  const root = await mkdtemp(resolve(tmpdir(), 'docs-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(resolve(root, 'docs'))
  await writeFile(resolve(root, 'docs/index.md'), source)
  return readSite(root, '/book/')
}
test('directory indexes only match a full filename', () => {
  assert.equal(route('index.md'), '')
  assert.equal(route('ja/index.md'), 'ja/')
  assert.equal(route('subindex.md'), 'subindex.html')
})
test('Unicode, explicit IDs, duplicate headings and fenced text', async (t) => {
  const [page] = await site(
    t,
    '# Café\n## Café\n## 日本語\n## Title {#kept}\n\n~~~\n<Counter />\n~~~',
  )
  assert.ok(page)
  assert.deepEqual(
    page.headings.map((h) => h.id),
    ['cafe', 'cafe-1', '日本語', 'kept'],
  )
  assert.match(createMarkdownRenderer().render('~~~\n<Counter />\n~~~'), /&lt;Counter/)
})
test('check fragments', async (t) => {
  await assert.rejects(site(t, '# Start\n\n[Next](#missing)'), /broken link/)
})
test('check missing article', async (t) => {
  await assert.rejects(site(t, '[Next](next.md)'), /broken link/)
})
test('check missing image', async (t) => {
  await assert.rejects(site(t, '![icon](missing.svg)'), /broken link/)
})
test('validate deployment base', async () => {
  await assert.rejects(readSite('examples/guide', '/manual/../'), /Expected a base/)
})
test('exclude drafts and preserve language metadata', async () => {
  const pages = await readSite('examples/locales', '/')
  assert.equal(pages.length, 3)
  assert.equal(pages.find((p) => p.href === '/ja/')?.lang, 'ja')
  assert.equal(pages.find((p) => p.file === 'selector.md')?.search, false)
})
test('reject invalid metadata types', async (t) => {
  await assert.rejects(site(t, '---\nsearch: "false"\n---\n# Guide'), /expected boolean/)
})
