import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

interface Sample {
  mode: string
  phase: string
  round: number
  ms: number
  bytes: number
  cacheBytes: number
  peakKiB: number
  searchBytes: number
  counters: Record<string, number>
}
interface Query {
  ok: boolean
  issues: string[]
  mode: string
  locale: string
  query: string
  round: number
  firstMs: number
  searchBytes: number
  firstBytes: number
  firstRequests: number
  rank: number
  jumped: boolean
  top: string
  pageRequests: number
}
function read<T>(name: string): T[] {
  return readFileSync(join(process.argv[2], name), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as T)
}
function quantile(values: number[], fraction = 0.5) {
  return values.toSorted((a, b) => a - b)[Math.ceil(fraction * values.length) - 1]
}
const trials = read<Sample>('libraries.jsonl')
const pipeline = process.argv.includes('--pipeline')
const manifest = process.argv.includes('--manifest')
assert.equal(trials.length, pipeline ? 42 : 84)
if (pipeline) {
  const order = trials.filter((r) => r.phase === 'cold').map((r) => r.mode)
  const pair = ['previous', 'vize-docs']
  assert.deepEqual(
    order,
    Array.from({ length: 7 }, (_, i) => (i % 2 ? pair.toReversed() : pair)).flat(),
  )
}
const builds = []
for (const mode of pipeline
  ? ['previous', 'vize-docs']
  : ['previous', 'cache', 'workers', 'dictionary', 'search', 'vize-docs']) {
  for (const phase of ['cold', 'warm', 'edit']) {
    const rows = trials.filter((r) => r.mode === mode && r.phase === phase)
    if (
      !rows.length &&
      phase !== 'cold' &&
      !['previous', 'cache', 'vize-docs'].includes(mode)
    )
      continue
    assert.deepEqual(
      rows.map((r) => r.round),
      [1, 2, 3, 4, 5, 6, 7],
    )
    const control = trials.filter((r) => r.mode === 'previous' && r.phase === phase)
    const times = rows.map((r) => r.ms)
    const median = quantile(times)
    const baseline = quantile(control.map((r) => r.ms))
    for (const row of rows) {
      assert.equal(row.bytes, rows[0].bytes)
      assert.ok(!row.counters.workerFallback && !row.counters.cacheSaveFailed)
      if (pipeline && mode === 'vize-docs') {
        const c = row.counters
        assert.equal(c.staticArticles, 252)
        if (phase !== 'cold') {
          const hits = phase === 'warm' ? 481 : 480
          assert.equal(c.diskMarkdownHits, hits)
          assert.equal(c.ssrCacheHits, hits)
          assert.equal(c.articleHits, hits)
          assert.equal(c.serverBundleHits, 1)
          if (phase === 'warm') {
            assert.equal(c.clientBundleHits, 1)
            assert.equal(c.outputWritten, 0)
          } else {
            if (manifest) {
              assert.equal(c.independentIndexes, 7)
              assert.equal(c.clientBundleHits, 1)
              assert.ok(c.outputWritten < 10)
            } else assert.equal(c.clientModuleHits, 229)
            assert.equal(c.diskSearchHits, 480)
            assert.equal(c.localeHits, 6)
          }
        }
      } else if (mode !== 'previous' && phase !== 'cold') {
        for (const key of [
          'diskMarkdownHits',
          'diskSearchHits',
          'preparedHits',
          'ssrCacheHits',
        ])
          assert.equal(row.counters[key], phase === 'warm' ? 481 : 480)
        assert.equal(row.counters.localeHits, phase === 'warm' ? 7 : 6)
      }
    }
    builds.push({
      mode,
      phase,
      median,
      range: [Math.min(...times), Math.max(...times)],
      reductionPercent: Math.round(((baseline - median) * 1000) / baseline) / 10,
      faster: times.filter((ms, i) => ms < control[i].ms).length,
      peakKiB: quantile(rows.map((r) => r.peakKiB)),
      bytes: rows[0].bytes,
      searchBytes: rows[0].searchBytes,
      cacheBytes: quantile(rows.map((r) => r.cacheBytes)),
    })
  }
}
const browser = []
for (const file of process.argv.slice(3).filter((arg) => !arg.startsWith('--'))) {
  const rows = read<Query>(file)
  const control = rows.filter((r) => r.mode === 'previous')
  for (const mode of ['previous', 'vize-docs']) {
    const queries = rows.filter((r) => r.mode === mode)
    assert.equal(queries.length, 42)
    for (const q of queries) {
      const before = control.find((r) => r.round === q.round && r.locale === q.locale)
      assert.ok(before && q.ok && !q.issues.length)
      assert.equal(q.top, before.top)
      assert.equal(q.jumped, before.jumped)
      assert.equal(q.rank, before.rank)
      assert.equal(q.firstRequests, before.firstRequests)
      assert.equal(q.pageRequests, 0)
    }
    browser.push({
      file,
      mode,
      firstBytes: quantile(queries.map((q) => q.firstBytes)),
      initialRequests: quantile(queries.map((q) => q.firstRequests)),
      searchBytes: quantile(queries.map((q) => q.searchBytes)),
      p95Ms: quantile(
        queries.map((q) => q.firstMs),
        0.95,
      ),
      jumps: queries.filter((q) => q.jumped).length,
      rankOne: queries.filter((q) => q.rank === 1).length,
    })
  }
}
console.log(JSON.stringify({ builds, browser }, null, 2))
