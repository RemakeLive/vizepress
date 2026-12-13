import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import {
  readFileSync,
  readdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import type { NativeAddon } from '../src/node/native.ts'

const directory = process.argv[2]
assert.ok(directory)
const lab = resolve(directory)
const path = resolve('target/release/docs.node')
const input = readFileSync(join(lab, 'control.records'), 'utf8')
const runtime = process.versions.bun ? 'bun' : 'node'
const before = performance.now()
const binding = createRequire(import.meta.url)(path) as NativeAddon
const loadMs = performance.now() - before
const cli = resolve(
  'target/release/docs-cli' + (process.platform === 'win32' ? '.exe' : ''),
)
const results: Record<string, unknown>[] = []
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const markdownDir = join(lab, 'site/docs/content')
const pages = readdirSync(markdownDir, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.md'))
  .sort()
const batch = JSON.stringify(pages.map((f) => readFileSync(join(markdownDir, f), 'utf8')))
const hashList = (indexes: Record<string, Buffer>) =>
  Object.fromEntries(
    Object.keys(indexes)
      .sort()
      .map((k) => [k, digest(indexes[k])]),
  )
let expected: Record<string, string> | undefined
for (let round = 1; round <= 7; round++) {
  const directory = mkdtempSync(join(lab, 'cli-'))
  const measurements: Record<string, number> = {}
  const fixtures: Record<string, Buffer> = {}
  try {
    function napi() {
      let mark = performance.now()
      const echo = binding.echoBatch(input)
      measurements.echoMs = performance.now() - mark
      assert.equal(echo, input)
      mark = performance.now()
      const indexes = binding.buildIndexes(input)
      measurements.napiMs = performance.now() - mark
      const dir = join(directory, 'node')
      mkdirSync(dir)
      for (const [name, bytes] of Object.entries(indexes))
        writeFileSync(join(dir, name + '.vdi'), bytes)
      measurements.napiEndToEndMs = performance.now() - mark
      expected ??= hashList(indexes)
      assert.deepEqual(hashList(indexes), expected)
      assert.equal(Object.keys(indexes).length, 6)
      mark = performance.now()
      const output = binding.renderBatch(batch)
      measurements.markdownBatchMs = performance.now() - mark
      const docs: unknown[] = JSON.parse(output)
      assert.equal(docs.length, pages.length)
      measurements.markdownEligible = docs.filter(Boolean).length
    }
    function processIndex() {
      const empty = performance.now()
      const probe = spawnSync(cli, [directory], { input: '[]', encoding: 'utf8' })
      measurements.emptyProcessMs = performance.now() - empty
      assert.equal(probe.status, 0, probe.stderr)
      const mark = performance.now()
      const child = spawnSync(cli, [directory], { input, encoding: 'utf8' })
      measurements.cliMs = performance.now() - mark
      assert.equal(child.status, 0, child.stderr)
      const stats: Record<string, number> = JSON.parse(child.stdout)
      Object.assign(measurements, stats)
      measurements.startupExitAndPipeMs =
        measurements.cliMs - (stats.parseUs + stats.coreUs + stats.writeUs) / 1000
      for (const name of readdirSync(directory).filter((f) => f.endsWith('.vdi'))) {
        fixtures[name.slice(0, -4)] = readFileSync(join(directory, name))
      }
    }
    for (const run of round % 2 ? [napi, processIndex] : [processIndex, napi]) run()
    assert.deepEqual(hashList(fixtures), expected)
    results.push({ round, ...measurements })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
const data = {
  runtime,
  version: process.versions.bun ?? process.version,
  loadMs,
  inputBytes: Buffer.byteLength(input),
  expected,
  results,
}
writeFileSync(join(lab, runtime + '-boundary.json'), JSON.stringify(data, null, 2) + '\n')
console.log(runtime, results.length, 'paired calls verified')
