import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { parse, type DefaultTreeAdapterMap } from 'parse5'

const [, , original, candidate] = process.argv
if (!original || !candidate) throw Error('Supply the two built output directories')
async function routes(dir: string) {
  return (await readdir(dir, { recursive: true }))
    .filter((p) => p.endsWith('.html'))
    .sort()
}

async function inspect(root: string, file: string) {
  const document = parse(await readFile(join(root, file), 'utf8'))
  const anchors: string[] = []
  const links: string[] = []
  const articleLinks: string[] = []
  const prose: string[] = []
  const metadata: string[] = []
  const code: string[] = []
  function visit(node: DefaultTreeAdapterMap['node'], inside = false, pre = false) {
    if ('tagName' in node) {
      const attr = (name: string) => node.attrs.find((a) => a.name === name)?.value
      if (node.tagName === 'main') inside = true
      if (inside && node.tagName === 'pre') {
        pre = true
        code.push('')
      }
      if (node.tagName === 'html') metadata.push(attr('lang') ?? '', attr('dir') ?? '')
      if (node.tagName === 'meta' && attr('name') === 'description')
        metadata.push(attr('content') ?? '')
      if (node.tagName === 'title')
        metadata.push(node.childNodes.map((n) => ('value' in n ? n.value : '')).join(''))
      if (node.tagName === 'a' && attr('href')) {
        links.push(attr('href')!)
        if (inside) articleLinks.push(attr('href')!)
      }
      if (inside && /^h[1-6]$/.test(node.tagName)) anchors.push(attr('id') ?? '')
    }
    if (inside && 'value' in node) {
      prose.push(node.value)
      if (pre) code[code.length - 1] += node.value
    }
    if ('childNodes' in node) for (const child of node.childNodes) visit(child, inside, pre)
  }
  visit(document)
  return {
    metadata,
    code,
    anchors,
    links,
    articleLinks,
    destinations: [...new Set(links)].sort(),
    prose: prose.join('').replace(/\s+/g, ' ').trim(),
  }
}
const files = await routes(original)
assert.ok(files.length)
assert.deepEqual(await routes(candidate), files)
let headings = 0,
  links = 0
const failures = new Map<string, string[]>()
for (const file of files) {
  const a = await inspect(original, file)
  const b = await inspect(candidate, file)
  for (const key of [
    'metadata',
    'code',
    'anchors',
    'links',
    'articleLinks',
    'destinations',
    'prose',
  ] as const) {
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) {
      if (!failures.has(key)) failures.set(key, [])
      const errors = failures.get(key)!
      errors.push(file)
      if (errors.length < 3) {
        const x = JSON.stringify(a[key]),
          y = JSON.stringify(b[key])
        let i = 0
        while (x[i] === y[i]) i++
        console.log(
          file,
          key,
          x.slice(Math.max(i - 46, 0), i + 75),
          'vs',
          y.slice(Math.max(i - 46, 0), i + 75),
        )
      }
    }
  }
  headings += a.anchors.length
  links += a.links.length
}
console.log({
  pages: files.length,
  headings,
  links,
  differences: Object.fromEntries(
    [...failures].map(([key, files]) => [key, files.length]),
  ),
})
if (failures.size) process.exitCode = 1
