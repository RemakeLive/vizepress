import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate as tick } from 'node:timers/promises'
import { mkdtemp, readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'
import { createPrefetchQueue } from '../src/libraries/docs-prefetch.ts'
import { OutputSession } from '../src/libraries/docs-output.ts'
import { finishAssets } from '../src/libraries/docs-assets.ts'
import { compilerKey, reusableModule } from '../src/libraries/docs-compiler.ts'
import { staticArticle } from '../src/libraries/docs-content.ts'

test('intent queue cancels stale requests, limits concurrency, promotes and evicts', async () => {
  const started: string[] = []
  const pending = new Map<string, () => void>()
  const queue = createPrefetchQueue(
    (url, signal, priority) =>
      new Promise<void>((done, fail) => {
        started.push(url + ':' + priority)
        pending.set(url, done)
        signal.addEventListener('abort', () => fail(Error('cancelled')))
      }),
    2,
    1,
  )
  queue.add('one')
  queue.add('one')
  queue.add('two')
  queue.add('three', 'high')
  await tick()
  assert.deepEqual(started, ['one:low'])
  queue.cancel('one')
  await tick()
  assert.equal(started[1], 'three:high')
  pending.get('three')!()
  await tick()
  assert.equal(started[2], 'two:low')
  pending.get('two')!()
  await tick()
  queue.add('three')
  queue.visited('four')
  queue.add('two')
  await tick()
  assert.deepEqual(started, ['one:low', 'three:high', 'two:low', 'two:low'])
  queue.clear()
})
test('only pure Markdown can bypass the SFC transform', () => {
  const wrap = (body: string) =>
    '<script lang="ts">\nexport const __pageData = JSON.parse("{}")\nexport default {name:"test.md"}</script>\n<template><div>' +
    body +
    '</div></template>'
  const source = wrap('<h2>Hello</h2>\n<p>world</p>')
  assert.equal(staticArticle(source)?.nodes, 2)
  for (const body of [
    '<Demo/>',
    '<span>{{ x }}</span>',
    '<video/>',
    '<button @click="a">Go</button>',
    '<p>hi</p><img src="./local.png">',
  ])
    assert.equal(staticArticle(wrap(body)), undefined)
  assert.ok(!reusableModule(source + '<style scoped>p{color:red}</style>'))
  assert.notEqual(compilerKey(source, 'server', {}), compilerKey(source, 'client', {}))
  assert.notEqual(
    compilerKey(source, 'client', { a: true }),
    compilerKey(source, 'client', { a: false }),
  )
})
test('output verifies previous bytes and never links to live files', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'docs-output-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const live = join(root, 'live')
  const next = join(root, 'next')
  await mkdir(live)
  const files = [
    { name: 'a.txt', body: 'a'.repeat(2000) },
    { name: 'b.txt', body: 'b'.repeat(2000) },
  ] as const
  const cold = new OutputSession(live, join(root, 'absent'))
  await cold.emit(files)
  await writeFile(join(live, 'b.txt'), 'corrupt')
  const warm = new OutputSession(next, live, cold.manifest)
  await warm.emit(files)
  assert.equal(warm.reused, 1)
  assert.equal(await readFile(join(next, 'b.txt'), 'utf8'), files[1].body)
  await writeFile(join(next, 'a.txt'), 'edited')
  assert.equal(await readFile(join(live, 'a.txt'), 'utf8'), files[0].body)
  await assert.rejects(warm.emit([{ name: '../escape', body: 'unsafe' }]))
  await finishAssets(next, { precompress: ['gzip', 'br'] })
  for (const [ext, decode] of [
    ['.gz', gunzipSync],
    ['.br', brotliDecompressSync],
  ] as const)
    assert.equal(
      decode(await readFile(join(next, 'b.txt' + ext))).toString(),
      files[1].body,
    )
})

test('a locale module round trips literal quotes and code-like search content', async () => {
  const { localeModule } = await import('../src/libraries/search-encoder.ts')
  const value = JSON.stringify({
    title: "d'Artagnan",
    body: [
      '\\',
      '\\"',
      "\\'",
      '雪',
      'line\nbreak',
      '`',
      '${oops}',
      "';throw Error(1);//",
    ],
  })
  const module = localeModule(JSON.stringify(value))
  const result: { default: unknown } = await import(
    'data:text/javascript;base64,' + Buffer.from(module).toString('base64')
  )
  assert.equal(result.default, value)
})
