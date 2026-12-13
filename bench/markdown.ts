import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { MarkdownEnv } from '../src/node/shared.ts'
const [root, build = '.'] = process.argv.slice(2)
assert.ok(root)
const content = resolve(root)
const dist = (file: string) =>
  pathToFileURL(resolve(build, 'dist/node', file + '.js')).href
const { nativeRenderer }: typeof import('../src/node/native.ts') = await import(
  dist('native')
)
const { createMarkdownRenderer }: typeof import('../src/node/markdown/markdown.ts') =
  await import(dist('markdown/markdown'))
process.env.VIZEDOCS_NATIVE = 'markdown'
process.env.VIZEDOCS_ADDON = resolve('target/release/docs.node')
const native = nativeRenderer({})
assert.ok(native, 'Node addon unavailable')
const md = await createMarkdownRenderer(content)
const files = (await readdir(content, { recursive: true }))
  .filter((f) => f.endsWith('.md'))
  .sort()
const matching: string[] = [],
  differences: string[] = []
const sources = await Promise.all(
  files.map((file) => readFile(resolve(content, file), 'utf8')),
)
const documents = await Promise.all(
  files.map(async (file, i) => {
    const env: MarkdownEnv = {
      path: resolve(content, file),
      relativePath: file,
      cleanUrls: false,
      localeIndex: file.split('/')[0],
    }
    const html = await native(sources[i], env)
    return { html, env }
  }),
)
for (const [i, { html, env }] of documents.entries()) {
  if (html === undefined) continue
  const reference: MarkdownEnv = {
    path: env.path,
    relativePath: env.relativePath,
    cleanUrls: false,
    localeIndex: env.localeIndex,
  }
  const expected = await md.renderAsync(sources[i], reference)
  try {
    assert.deepEqual(env.frontmatter, reference.frontmatter)
    assert.equal(env.content, reference.content)
    assert.equal(env.title, reference.title)
    assert.deepEqual(env.links, reference.links ?? [])
    assert.deepEqual(env.linkLines, reference.linkLines ?? [])
    assert.equal(html, expected)
    matching.push(files[i])
  } catch (e) {
    differences.push(files[i])
    let k = 0
    while (k < html.length && html[k] === expected[k]) k++
    if (differences.length <= 3)
      console.error(
        files[i],
        html === expected
          ? (e as Error).message.slice(0, 210)
          : [
              html.slice(Math.max(k - 27, 0), k + 54),
              expected.slice(Math.max(k - 27, 0), k + 54),
            ],
      )
  }
}
console.log(
  JSON.stringify({
    pages: files.length,
    native: matching.length,
    fallback: files.length - matching.length - differences.length,
    differences,
  }),
)
assert.ok(matching.length)
assert.equal(differences.length, 0)
