import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { hash } from 'node:crypto'
import {
  appendFileSync,
  closeSync,
  cpSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { metadata } from './metadata.ts'
import { cpus } from 'node:os'
import { join, resolve } from 'node:path'

// Only a fresh, local sandbox is writable. Build the committed renderer
// separately so its compilation never enters the site build measurements.
const [directory, checkout, revision = 'HEAD', candidate = 'HEAD', previous] =
  process.argv.slice(2)
assert.ok(
  directory && checkout,
  'Supply a new scratch directory and a local TikTools checkout',
)
assert.equal(process.platform, 'linux', 'Peak RSS sampling requires /proc')
const lab = resolve(directory)
const app = realpathSync(checkout)
const site = join(lab, 'site')
const fork = join(lab, 'fork')
const cwd = join(site, 'docs')
const dist = join(site, 'dist/docs')
const alias = join(cwd, 'node_modules/vitepress')
const snapshots = join(lab, 'snapshots')
const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
const commit = (cwd: string, ref: string) =>
  git(cwd, 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}')
const original = commit(app, revision)
const custom = commit('.', candidate)
const reference = previous ? 'previous' : 'vitepress'
const previousCommit = previous && commit('.', previous)
mkdirSync(lab)
mkdirSync(fork)
mkdirSync(snapshots)
git(lab, 'clone', '--quiet', '--no-hardlinks', '--no-checkout', app, site)
git(
  site,
  'sparse-checkout',
  'set',
  'docs',
  'scripts/lib',
  'src/web',
  'src/automation/contracts/generated',
)
git(site, 'checkout', '--quiet', '--detach', original)
assert.equal(commit(site, 'HEAD'), original)
function prepare(target: string, revision: string) {
  const archive = target + '.tar'
  git('.', 'archive', '--output=' + archive, revision)
  execFileSync('tar', ['xf', archive], { cwd: target })
  if (previousCommit) {
    // Each fork needs the optional packages from its own lockfile.
    execFileSync('bun', ['ci', '--offline', '--ignore-scripts'], {
      cwd: target,
      stdio: 'inherit',
    })
  } else symlinkSync(realpathSync('node_modules'), join(target, 'node_modules'), 'dir')
  execFileSync('npm', ['run', 'build'], { cwd: target, stdio: 'inherit' })
}
prepare(fork, custom)
const prior = join(lab, 'previous')
if (previousCommit) {
  mkdirSync(prior)
  prepare(prior, previousCommit)
}
const installed = (name: string) => realpathSync(join(app, 'docs/node_modules', name))
for (const dir of [site, cwd]) {
  mkdirSync(join(dir, 'node_modules'))
  symlinkSync(installed('vue'), join(dir, 'node_modules/vue'), 'dir')
}
symlinkSync(installed('github-slugger'), join(cwd, 'node_modules/github-slugger'), 'dir')
const engines = {
  vitepress: { root: installed('vitepress'), cli: 'bin/vitepress.js' },
  previous: { root: prior, cli: 'dist/node/cli.js' },
  'vize-docs': { root: fork, cli: 'dist/node/cli.js' },
}
type Engine = keyof typeof engines
const modes: Engine[] = [reference, 'vize-docs']
function version(root: string, name?: string) {
  const path = join(root, 'package.json')
  const manifest = name ? createRequire(path).resolve(name + '/package.json') : path
  const pkg: unknown = JSON.parse(readFileSync(manifest, 'utf8'))
  assert.ok(
    pkg && typeof pkg === 'object' && 'version' in pkg && typeof pkg.version === 'string',
  )
  return pkg.version
}
const vite = version(fork, 'vite')
const vue = version(installed('vue'))
for (const mode of modes) {
  const { root } = engines[mode]
  assert.equal(version(root, 'vite'), vite)
  assert.equal(version(root, 'vue'), vue)
}
const contents = readdirSync(join(cwd, 'content'), {
  recursive: true,
  encoding: 'utf8',
}).filter((p) => p.endsWith('.md'))
const pages = Object.fromEntries(
  ['en', 'es', 'fr', 'pt', 'ja', 'zh'].map((lang) => [
    lang,
    contents.filter((s) => s.startsWith(lang + '/')).length,
  ]),
)
const save = (name: string, value: unknown) =>
  writeFileSync(join(lab, name), JSON.stringify(value, null, 2) + '\n')
save('inputs.json', {
  revision: original,
  custom,
  baseline: previousCommit || version(engines.vitepress.root),
  node: process.version,
  cpu: cpus()[0].model,
  vue,
  vite,
  pages,
  total: contents.length,
  command: 'vitepress build .',
  cwd: 'docs',
  config: 'original',
})
const env = { ...process.env }
for (const key of Object.keys(env))
  if (key.startsWith('VIZEDOCS_') || ['BUNDLE_ONLY', 'NODE_COMPILE_CACHE'].includes(key))
    delete env[key]
const first = new Map<Engine, ReturnType<typeof inventory>>()
function inventory() {
  const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(dist.length + 1))
    .sort()
  const read = (f: string) => readFileSync(join(dist, f))
  const size = (list: string[]) =>
    list.reduce((n, file) => n + statSync(join(dist, file)).size, 0)
  const html = files.filter((f) => f.endsWith('.html'))
  const lean = files.filter((f) => f.endsWith('.lean.js'))
  const search = files.filter((f) => f.includes('/@localSearchIndex'))
  const duplicate = lean.filter((f) =>
    read(f).equals(read(f.replace(/\.lean\.js$/, '.js'))),
  )
  const indexes = search.map((f) => hash('sha256', read(f))).sort()
  assert.ok(search.length && html.length)
  return {
    html,
    indexes,
    files: files.length,
    bytes: size(files),
    leanFiles: lean.length,
    leanBytes: size(lean),
    duplicateLeanFiles: duplicate.length,
    searchBytes: size(search),
    previewBytes: size(
      files.filter(
        (f) => f.includes('/@localSearchPreview') || /\/search\/\w+\/\w+\.json$/.test(f),
      ),
    ),
    dialogBytes: size(
      files.filter((f) => f.includes('/VPLocalSearchBox.') && f.endsWith('.js')),
    ),
  }
}

if (process.argv.includes('--libraries')) {
  assert.ok(previousCommit)
  const { benchmark } = await import('./libraries.ts')
  benchmark({lab,cwd,dist,alias,snapshots,fork,prior,env,inventory})
  process.exit(0)
}

async function build(mode: Engine, round: number) {
  const id = round + '-' + mode
  const pkg = engines[mode]
  const tmp = join(lab, 'tmp-' + id)
  mkdirSync(tmp)
  for (const path of [
    dist,
    join(cwd, '.vitepress/cache'),
    join(cwd, 'content/node_modules/.vize'),
    join(cwd, '.vitepress/.temp'),
  ]) {
    rmSync(path, { force: true, recursive: true })
  }
  symlinkSync(pkg.root, alias, 'dir')
  const fd = openSync(join(lab, id + '.log'), 'w')
  console.log(new Date().toISOString(), id)
  const start = performance.now()
  const child = spawn(process.execPath, [join(alias, pkg.cli), 'build', '.'], {
    cwd,
    env: { ...env, TMPDIR: tmp },
    stdio: ['ignore', fd, fd],
  })
  let peakKiB = 0
  const sample = setInterval(() => {
    try {
      const status = readFileSync('/proc/' + child.pid + '/status', 'utf8')
      peakKiB = Math.max(peakKiB, Number(status.match(/VmHWM:\s+(\d+)/)?.[1] ?? 0))
    } catch {
      /* Process exited between reads. */
    }
  }, 150)
  const code = await new Promise<number | null>((res, rej) => {
    child.on('error', rej)
    child.on('close', res)
  }).finally(() => {
    clearInterval(sample)
    closeSync(fd)
  })
  const ms = Math.round(performance.now() - start)
  unlinkSync(alias)
  const stats = code === 0 ? inventory() : undefined
  const result = {
    id,
    mode,
    round,
    ok: code === 0,
    ms,
    peakKiB,
    bytes: stats?.bytes,
    html: stats?.html.length,
    files: stats?.files,
  }
  appendFileSync(join(lab, 'builds.jsonl'), JSON.stringify(result) + '\n')
  console.log(result.ms, result.html, result.bytes)
  assert.ok(stats && peakKiB, 'Check ' + id + '.log')
  if (round === 1) {
    first.set(mode, stats)
    cpSync(dist, join(snapshots, mode), { recursive: true })
  } else assert.deepEqual(stats, first.get(mode), id + ' changed the output inventory')
  return result
}

const results: Awaited<ReturnType<typeof build>>[] = []
for (let round = 1; round <= 7; round++) {
  for (const mode of round % 2 ? modes : modes.toReversed())
    results.push(await build(mode, round))
}
const baseline = first.get(reference)!
const current = first.get('vize-docs')!
assert.deepEqual(current.html, baseline.html)
assert.deepEqual(current.indexes, baseline.indexes)
assert.equal(current.duplicateLeanFiles, 0)
const output = join(snapshots, 'vize-docs')
assert.deepEqual(
  metadata(output, contents.length),
  metadata(join(snapshots, reference), contents.length),
)
const modules = new Set(
  readdirSync(output, { recursive: true, encoding: 'utf8' }).filter((f) =>
    f.endsWith('.js'),
  ),
)
let hydration = 0
for (const file of current.html) {
  if (file === '404.html') continue
  const source = readFileSync(join(output, file), 'utf8')
  const match = source.match(
    /<link rel="modulepreload" href="[^"]*?(assets\/[^"]+\.md\.[\w-]+(?:\.lean)?\.js)"/,
  )
  assert.ok(match && modules.has(match[1]), 'Missing page preload for ' + file)
  if (source.includes('id="app" data-vp-full')) {
    assert.ok(!match[1].endsWith('.lean.js'))
    assert.ok(!modules.has(match[1].replace(/\.js$/, '.lean.js')))
  } else {
    assert.ok(match[1].endsWith('.lean.js'))
    hydration++
  }
}
assert.equal(hydration, current.leanFiles)
for (const file of modules) {
  const path = join(output, file)
  assert.ok(!readFileSync(path).includes('__VD_BLOCK_'), file)
  if (file.endsWith('.lean.js'))
    assert.ok(
      statSync(path).size < statSync(path.replace(/\.lean\.js$/, '.js')).size,
      file,
    )
}
const summary = Object.fromEntries(
  modes.map((mode) => {
    const rows = results.filter((r) => r.mode === mode)
    const median = (key: 'ms' | 'peakKiB') =>
      rows.map((r) => r[key]).sort((a, b) => a - b)[3]
    const { html, indexes, ...info } = first.get(mode)!
    return [
      mode,
      {
        medianMs: median('ms'),
        peakKiB: median('peakKiB'),
        html: html.length,
        indexes: indexes.length,
        ...info,
      },
    ]
  }),
)
save('comparison.json', summary)
console.table(summary)
execFileSync(
  process.execPath,
  ['tests/compare.ts', ...modes.map((m) => join(snapshots, m))],
  { stdio: 'inherit' },
)
