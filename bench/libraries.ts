import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  appendFileSync,
  cpSync,
  readFileSync,
  writeFileSync,
  rmSync,
  openSync,
  closeSync,
  symlinkSync,
  unlinkSync,
  statSync,
  existsSync,
  mkdirSync,
} from 'node:fs'
import { join, resolve } from 'node:path'

interface Lab {
  lab: string
  cwd: string
  dist: string
  alias: string
  snapshots: string
  fork: string
  prior: string
  env: NodeJS.ProcessEnv
  inventory: () => {
    html: string[]
    indexes: string[]
    bytes: number
    searchBytes: number
    duplicateLeanFiles: number
  }
}
interface Profile {
  timings: Record<string, number>
  counters: Record<string, number>
  peakKiB: number
}
export function benchmark({
  lab,
  cwd,
  dist,
  alias,
  snapshots,
  fork,
  prior,
  env,
  inventory,
}: Lab) {
  const addon = resolve('target/release/docs.node')
  assert.ok(existsSync(addon), 'Run npm run native:build first')
  const cache = { VIZEDOCS_CACHE: 'trial-v1' }
  const workers = { VIZEDOCS_WORKERS: '4' }
  const dictionary = { VIZEDOCS_STATIC: 'dictionary' }
  const search = { VIZEDOCS_SEARCH: 'gzip' }
  const modes: Record<string, NodeJS.ProcessEnv> = {
    previous: {},
    cache,
    workers,
    dictionary,
    search,
    'vize-docs': { ...cache, ...workers, ...dictionary, ...search },
  }
  if (process.argv.includes('--pipeline')) {
    modes.previous = { ...cache, ...workers }
    modes['vize-docs'] = {
      ...cache,
      ...workers,
      VIZEDOCS_CONTENT: '1',
      VIZEDOCS_INCREMENTAL: 'trial-v1',
      VIZEDOCS_COMPILER: '1',
      VIZEDOCS_OUTPUT: '1',
    }
  }
  if (process.argv.includes('--manifest')) {
    assert.ok(process.argv.includes('--pipeline'))
    modes.previous = { ...modes['vize-docs'] }
    modes['vize-docs'].VIZEDOCS_MANIFEST = '1'
  }
  const page = join(cwd, 'content/en/user/preferences/faq.md')
  const original = readFileSync(page, 'utf8')
  const probe = 'LibraryInvalidationExample'
  const file = join(cwd, '.vitepress/cache/vizedocs-v1.bin')
  const selected = process.env.LIBRARY_CASES?.split(',') ?? Object.keys(modes)
  const rounds = Number(process.env.LIBRARY_ROUNDS ?? 7)
  const saved = new Map<string, ReturnType<typeof inventory>>()
  for (let round = 1; round <= rounds; round++) {
    const offset =
      selected.length === 2 ? 0 : Math.floor((round - 1) / 2) % selected.length
    const order = [...selected.slice(offset), ...selected.slice(0, offset)]
    for (const mode of round % 2 ? order : order.reverse()) {
      assert.ok(Object.hasOwn(modes, mode))
      for (const path of [
        dist,
        join(cwd, '.vitepress/cache'),
        join(cwd, '.vitepress/.temp'),
        join(cwd, 'content/node_modules/.vize'),
      ])
        rmSync(path, { recursive: true, force: true })
      const tmp = join(lab, 'tmp-' + round + '-' + mode)
      mkdirSync(tmp)
      symlinkSync(mode === 'previous' ? prior : fork, alias, 'dir')
      try {
        for (const phase of mode === 'previous' ||
        mode === 'cache' ||
        mode === 'vize-docs'
          ? ['cold', 'warm', 'edit']
          : ['cold']) {
          const id = [round, mode, phase].join('-')
          const profile = join(lab, id + '.json')
          const log = openSync(join(lab, id + '.log'), 'w')
          if (phase === 'edit') writeFileSync(page, original + '\n\n' + probe + '\n')
          const start = performance.now()
          const run = spawnSync(
            process.execPath,
            [join(alias, 'dist/node/cli.js'), 'build', '.'],
            {
              cwd,
              env: {
                ...env,
                ...modes[mode],
                TMPDIR: tmp,
                VIZEDOCS_PROFILE: profile,
                VIZEDOCS_ADDON: addon,
              },
              stdio: ['ignore', log, log],
            },
          )
          const ms = Math.round(performance.now() - start)
          closeSync(log)
          assert.equal(run.status, 0, id)
          const { peakKiB, timings, counters } = JSON.parse(
            readFileSync(profile, 'utf8'),
          ) as Profile
          const stats = inventory()
          const { bytes, searchBytes, html } = stats
          const record = {
            round,
            mode,
            phase,
            ms,
            peakKiB,
            bytes,
            searchBytes,
            cacheBytes: existsSync(file) ? statSync(file).size : 0,
            counters,
            timings,
          }
          appendFileSync(join(lab, 'libraries.jsonl'), JSON.stringify(record) + '\n')
          console.log(id, ms, bytes, counters.ssrCacheHits, counters.diskMarkdownHits)
          assert.equal(html.length, 482)
          assert.equal(stats.duplicateLeanFiles, 0)
          assert.ok(!counters.workerFallback && !counters.cacheSaveFailed)
          assert.equal(
            readFileSync(join(dist, 'en/user/preferences/faq.html'), 'utf8').includes(
              probe,
            ),
            phase === 'edit',
          )
          if (phase !== 'cold' && mode !== 'previous')
            assert.equal(counters.diskMarkdownHits, phase === 'warm' ? 481 : 480)
          if (phase === 'warm' && mode !== 'previous')
            assert.equal(counters.ssrCacheHits, 481)
          const key = mode + (phase === 'edit' ? '-edit' : '')
          if (saved.has(key)) assert.deepEqual(stats, saved.get(key), id)
          else {
            saved.set(key, stats)
            cpSync(dist, join(snapshots, key), { recursive: true })
          }
        }
      } finally {
        writeFileSync(page, original)
        unlinkSync(alias)
      }
    }
  }
}
