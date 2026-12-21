import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, writeFile, rm, readFile, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { BuildCache } from '../src/libraries/docs-cache.ts'
import { DependencyGraph } from '../src/libraries/docs-graph.ts'
import { encodeLocale } from '../src/libraries/search-encoder.ts'
import { decodeLocale } from '../src/libraries/docs-search.ts'
import { compactBlocks } from '../src/libraries/docs-static.ts'

test('graph invalidates reverse dependencies, cycles and replaced edges', () => {
  const graph = new DependencyGraph()
  graph.track('theme', ['palette'])
  graph.track('guide', ['theme', 'snippet'])
  graph.track('hidden', ['theme'])
  graph.track('hidden', [])
  graph.track('palette', ['guide'])
  graph.track('faq', ['theme'])
  assert.deepEqual(
    graph.affected(['snippet']),
    new Set(['snippet', 'guide', 'palette', 'theme', 'faq']),
  )
  assert.deepEqual(graph.affected([]), new Set())
})

test('persistent cache checks dependencies, retained types, version and integrity', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'vd-checkpoint-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'cache')
  const dep = join(dir, 'include')
  const config = join(dir, 'config')
  await writeFile(config, 'light')
  await writeFile(dep, 'abc')
  const open = () => BuildCache.open(file, '1', [config])
  const first = await open()
  const data = { date: new Date(15), icons: new Set(['logo']) }
  first.set('cached', 'A', data, [dep])
  first.set('other', 'B', 'stable')
  assert.ok(await first.save())
  const second = await open()
  assert.deepEqual(second.get('cached', 'A'), data)
  assert.equal(second.get('cached', 'old'), undefined)
  assert.equal((await BuildCache.open(file, '2', [config])).get('other', 'B'), undefined)
  await writeFile(dep, 'def')
  const edited = await open()
  assert.equal(edited.get('cached', 'A'), undefined)
  assert.equal(edited.get('other', 'B'), 'stable')
  await unlink(dep)
  assert.equal((await open()).get('cached', 'A'), undefined)
  await writeFile(config, 'dark')
  assert.equal((await open()).get('other', 'B'), undefined)
  await writeFile(config, 'light')
  const bytes = await readFile(file)
  await writeFile(file, bytes.subarray(0, bytes.length - 1))
  assert.equal((await open()).get('other', 'B'), undefined)
})

test('checkpoint rechecks allowed destinations before reusing dependencies', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'vd-allowed-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'cache')
  const first = join(dir, 'first.md')
  const second = join(dir, 'second.md')
  await writeFile(first, 'same')
  await writeFile(second, 'same')
  const allowed = new Map([[first, first], [second, second]])
  const open = () => BuildCache.open(file, '1', [], (path) => allowed.get(path))
  const cache = await open()
  cache.set('page', '1', 'page', [first])
  cache.set('records', '1', 'records', [first])
  cache.set('other', '1', 'other', [second])
  assert.ok(await cache.save())
  assert.equal((await open()).get('page', '1'), 'page')
  allowed.set(first, second)
  assert.equal((await open()).get('page', '1'), undefined)
  allowed.delete(first)
  const changed = await open()
  assert.equal(changed.get('page', '1'), undefined)
  assert.equal(changed.get('records', '1'), undefined)
  assert.equal(changed.get('other', '1'), 'other')
  changed.set('page', '1', 'pending', [first])
  assert.ok(await changed.save())
  allowed.set(first, first)
  assert.equal((await open()).get('page', '1'), undefined)
})

test('compressed locale round trip retains accents, CJK, punctuation and HTML-like text', async () => {
  const value = JSON.stringify(['Áção, café, 中文, 例, \u0000, <> $& 😸'.repeat(1024)])
  const text = encodeLocale(value)
  assert.match(text, /^vd1:/)
  assert.equal(await decodeLocale(text), value)
  assert.equal(await decodeLocale(encodeLocale('{}')), '{}')
  await assert.rejects(decodeLocale(text.slice(0, 100)))
})

test('missing native static dictionary preserves original literals', () => {
  const saved = process.env.VIZEDOCS_ADDON
  try {
    process.env.VIZEDOCS_ADDON = resolve('missing.node')
    assert.deepEqual(compactBlocks(['<code>abc</code>'.repeat(1000)]), [])
  } finally {
    if (saved) process.env.VIZEDOCS_ADDON = saved
    else delete process.env.VIZEDOCS_ADDON
  }
})
