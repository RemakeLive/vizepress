import { spawnSync } from 'node:child_process'
import {
  appendFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const [, , directory, action = 'isolated', first = '1', last = '7'] = process.argv
assert.ok(directory)
const lab = resolve(directory),
  site = join(lab, 'site')
assert.equal(readFileSync(join(site, 'node_modules/.vizedocs-lab'), 'utf8'), 'disposable')
const output = join(site, 'dist/docs')
const group: Record<string, string[]> = {
  isolated: ['original', 'control'],
  native: ['markdown', 'control', 'index'],
  combined: ['control', 'both', 'fontless'],
  fonts: ['control', 'fontless'],
}
const modes = group[action] ?? action.split(',')
const records = join(lab, 'builds.jsonl')
const file = join(site, 'docs/.vitepress/theme/index.ts')
const theme = readFileSync(file, 'utf8').replace(
  "from 'vitepress/theme-without-fonts'",
  "from 'vitepress/theme'",
)
const alias = join(site, 'node_modules/vitepress')
const results = () =>
  existsSync(records)
    ? readFileSync(records, 'utf8')
        .trim()
        .split('\n')
        .map((x) => JSON.parse(x) as { trial: string; ok: boolean })
    : []
const size = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true }).reduce(
    (total, entry) =>
      total + (entry.isFile() ? statSync(join(entry.parentPath, entry.name)).size : 0),
    0,
  )

function trial(mode: string, round: number) {
  const root = mode === 'original' ? join(lab, 'original') : process.cwd()
  const key = action + '-' + round + '-' + mode
  if (results().some((r) => r.trial === key + '-warm' && r.ok)) return
  assert.ok(!existsSync(alias) || lstatSync(alias).isSymbolicLink())
  rmSync(alias, { force: true })
  symlinkSync(root, alias, 'dir')
  writeFileSync(
    file,
    mode === 'fontless'
      ? theme.replace("from 'vitepress/theme'", "from 'vitepress/theme-without-fonts'")
      : theme,
  )
  for (const dir of [
    'docs/content/node_modules/.vize',
    'docs/.vitepress/cache',
    'dist/docs',
  ])
    rmSync(join(site, dir), { recursive: true, force: true })
  for (const state of ['cold', 'warm']) {
    const trial = key + '-' + state
    const profile = join(lab, trial + '.json')
    const env = {
      ...process.env,
      VIZEDOCS_PROFILE: profile,
      VIZEDOCS_NATIVE: mode,
      VIZEDOCS_RECORDS: join(lab, mode + '.records'),
      VIZEDOCS_ADDON: resolve('target/release/docs.node'),
      VIZEDOCS_WASM: resolve('target/wasm32-unknown-unknown/wasm/docs_query.wasm'),
    }
    console.log(new Date().toISOString(), trial)
    const start = performance.now()
    const child = spawnSync(
      process.execPath,
      [join(root, 'dist/cli.js'), 'build', 'docs'],
      { env, cwd: site, encoding: 'utf8', timeout: 180000, maxBuffer: 8e6 },
    )
    const wallMs = Math.round(performance.now() - start)
    writeFileSync(join(lab, trial + '.log'), child.stdout + child.stderr)
    const ok = child.status === 0 && existsSync(profile)
    const data = ok
      ? (JSON.parse(readFileSync(profile, 'utf8')) as Record<string, unknown>)
      : { reason: child.error?.message ?? child.stderr.slice(-500) }
    const row = {
      trial,
      round,
      mode,
      state,
      ok,
      wallMs,
      ...data,
      bytes: ok ? size(output) : 0,
    }
    appendFileSync(records, JSON.stringify(row) + '\n')
    if (!ok) throw Error(trial + ' failed. See the trial log.')
    console.log(wallMs, row.bytes)
    const counters = (data as { counters: Record<string, number> }).counters
    if (mode === 'markdown' || mode === 'both')
      assert.ok(counters.nativePages > 0, 'No native pages')
    if (mode === 'index' || mode === 'both') assert.equal(counters.nativeIndexCalls, 1)
    const snapshot = join(
      lab,
      'snapshots',
      action === 'isolated' && mode === 'control' ? 'initial' : mode,
    )
    if (!existsSync(snapshot)) {
      mkdirSync(snapshot, { recursive: true })
      cpSync(output, snapshot, { recursive: true })
    }
    const assets = join(output, 'assets')
    const digests = readdirSync(assets, { recursive: true, encoding: 'utf8' })
      .filter((f) => /@localSearchIndex|^search-/.test(f))
      .sort()
      .map((f) =>
        createHash('sha256')
          .update(readFileSync(join(assets, f)))
          .digest('hex'),
      )
    assert.ok(digests.length >= 6)
    appendFileSync(join(lab, 'digests.jsonl'), JSON.stringify({ trial, digests }) + '\n')
  }
}
try {
  for (let round = Number(first); round <= Number(last); round++) {
    const order = round % 2 ? modes : [...modes].reverse()
    for (const mode of order) {
      if (process.env.ONLY && process.env.ONLY !== mode) continue
      trial(mode, round)
    }
  }
} finally {
  writeFileSync(file, theme)
}
