import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { languages } from './queries.ts'

interface Trial {
  round: number
  ok: boolean
  mode: string
}
interface Build extends Trial {
  trial: string
  state: string
  wallMs: number
  peakKiB: number
  bytes: number
  timings: Record<string, number>
  counters: Record<string, number>
}
interface Search extends Trial {
  locale: string
  rank: number
  count: number
  jumped: boolean
  firstMs: number
  typedMs: number
  firstBytes: number
  searchBytes: number
  firstRequests: number
  initMs?: number
  gunzipMs: number
  resources: [string, number, number][]
}
interface Edit extends Trial {
  visibleMs: number
  searchMs: number | null
  peakKiB: number
}
const dir = resolve(process.argv[2])
const input = (name: string) => readFileSync(join(dir, name), 'utf8')
const rows = <T>(name: string) =>
  input(name + '.jsonl')
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s) as T)
const builds = rows<Build>('builds')
const queries = rows<Search>('search')
const edits = rows<Edit>('edits')
const digests = rows<{ trial: string; digests: string[] }>('digests')
const round = (n: number) => Math.round(n * 100) / 100
function median(values: number[]) {
  assert.ok(values.length && values.every(Number.isFinite))
  const sorted = values.toSorted((a, b) => a - b)
  return round(
    (sorted[Math.floor((sorted.length - 1) / 2)] +
      sorted[Math.floor(sorted.length / 2)]) /
      2,
  )
}
function p95(values: number[]) {
  if (!values.length) return null
  return values.toSorted((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1]
}
function seven<T extends Trial>(data: T[]) {
  const good = data.filter((r) => r.ok).sort((a, b) => a.round - b.round)
  assert.deepEqual(
    good.map((r) => r.round),
    [1, 2, 3, 4, 5, 6, 7],
    data[0]?.mode,
  )
  return good
}
const comparison = []
const groups: Record<string, string[]> = {
  isolated: ['original', 'control'],
  native: ['control', 'markdown', 'index'],
  combined: ['control', 'both', 'fontless'],
}
for (const [group, modes] of Object.entries(groups)) {
  for (const state of ['cold', 'warm']) {
    const samples = (mode: string) =>
      seven(
        builds.filter(
          (b) => b.state === state && b.mode === mode && b.trial.startsWith(group + '-'),
        ),
      )
    const baseline = samples(modes[0])
    for (const mode of modes) {
      const set = samples(mode)
      const times = set.map((b) => b.wallMs)
      const wallMs = median(times)
      const change = set.map((b, i) => 100 * (b.wallMs / baseline[i].wallMs - 1))
      const activities = [...new Set(set.flatMap((r) => Object.keys(r.timings)))].sort()
      comparison.push({
        group,
        state,
        mode,
        wallMs,
        medianChangePct: round(
          100 * (wallMs / median(baseline.map((r) => r.wallMs)) - 1),
        ),
        pairedPct: median(change),
        pairedRangePct: [round(Math.min(...change)), round(Math.max(...change))],
        wins: change.filter((d) => d < 0).length,
        madMs: median(times.map((t) => Math.abs(t - wallMs))),
        rssMiB: median(set.map((b) => b.peakKiB / 1024)),
        bytes: median(set.map((b) => b.bytes)),
        ms: Object.fromEntries(
          activities.map((a) => [a, median(set.map((b) => b.timings[a] ?? 0))]),
        ),
      })
    }
  }
}
const hashsets = { mini: new Set<string>(), native: new Set<string>() }
for (const b of builds.filter((b) => b.ok)) {
  const row = digests.find((d) => d.trial === b.trial)
  assert.ok(row)
  if (['both', 'index'].includes(b.mode)) {
    assert.equal(b.counters.nativeIndexCalls, 1)
    hashsets.native.add(row.digests.join(' '))
  } else hashsets.mini.add(row.digests.join(' '))
  if (b.mode !== 'original') {
    assert.equal(b.counters.sharedSearchPages, 481)
    assert.equal(b.counters.sections, 3168)
    assert.equal(b.counters.customRenderCalls, 360)
    assert.equal(b.counters.markdownCacheHits, 481)
  }
  if (b.mode === 'both' || b.mode === 'markdown') assert.equal(b.counters.nativePages, 54)
}
const edit = ['original', 'control', 'markdown', 'index', 'both'].map((mode) => {
  const set = seven(edits.filter((r) => r.mode === mode))
  const refreshed = set.flatMap((r) => (r.searchMs === null ? [] : [r.searchMs]))
  return {
    mode,
    visibleMs: median(set.map((r) => r.visibleMs)),
    p95Ms: p95(set.map((r) => r.visibleMs)),
    refreshed: refreshed.length,
    searchMs: refreshed.length ? median(refreshed) : null,
    rssMiB: median(set.map((r) => r.peakKiB / 1024)),
  }
})
function summarize(set: Search[]) {
  const hits = set.filter((r) => r.count > 0)
  const init = set.flatMap((r) => (r.initMs === undefined ? [] : [r.initMs]))
  return {
    n: set.length,
    firstRequests: median(set.map((r) => r.firstRequests)),
    firstBytes: median(set.map((r) => r.firstBytes)),
    searchRequests: median(set.map((r) => r.resources.length)),
    searchBytes: median(set.map((r) => r.searchBytes)),
    meanSearchBytes: round(set.reduce((n, r) => n + r.searchBytes, 0) / set.length),
    medianMs: hits.length ? median(hits.map((r) => r.firstMs)) : null,
    p95Ms: p95(hits.map((r) => r.firstMs)),
    p95TypedMs: p95(hits.map((r) => r.typedMs)),
    p95SettlementMs: p95(set.map((r) => r.firstMs)),
    top1: set.filter((r) => r.rank === 1).length,
    top5: set.filter((r) => r.rank > 0 && r.rank <= 5).length,
    misses: set.filter((r) => !r.rank).length,
    empty: set.length - hits.length,
    jumps: set.filter((r) => r.jumped).length,
    initMs: init.length ? median(init) : null,
    gunzipMs: median(set.map((r) => r.gunzipMs)),
  }
}
const search = [
  'original',
  'control',
  'markdown',
  'index',
  'pagefind',
  'both',
  'fontless',
].map((mode) => {
  const set = queries.filter((r) => r.ok && r.mode === mode)
  const locales = Object.fromEntries(
    languages.map((locale) => [
      locale,
      summarize(seven(set.filter((r) => r.locale === locale))),
    ]),
  )
  return { mode, ...summarize(set), locales }
})
const boundary = ['node', 'bun'].map((runtime) => {
  const { results, loadMs, inputBytes } = JSON.parse(
    input(runtime + '-boundary.json'),
  ) as { results: Record<string, number>[]; loadMs: number; inputBytes: number }
  assert.equal(results.length, 7)
  return {
    runtime,
    loadMs: round(loadMs),
    inputBytes,
    ...Object.fromEntries(
      Object.keys(results[0])
        .filter((k) => k !== 'round')
        .map((k) => [k, median(results.map((r) => r[k]))]),
    ),
  }
})
const excluded = [...builds, ...edits, ...queries].filter((r) => !r.ok).length
const summary = {
  comparison,
  search,
  edit,
  boundary,
  uniqueMini: hashsets.mini.size,
  uniqueNative: hashsets.native.size,
  excluded,
}
writeFileSync(join(dir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
console.table(
  comparison.map(({ ms, ...r }) => ({
    ...r,
    pairedRangePct: r.pairedRangePct.join(' to '),
  })),
)
console.table(
  search.map(({ locales, ...r }) => ({ ...r, languages: Object.keys(locales).length })),
)
console.table(edit)
console.table(boundary)
console.log(
  'Unique MiniSearch and native sets',
  hashsets.mini.size,
  hashsets.native.size,
  'Unsuccessful trials',
  excluded,
)
