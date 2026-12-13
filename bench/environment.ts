import { readFileSync, statSync, writeFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { cpus, totalmem, release, availableParallelism } from 'node:os'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { languages } from './queries.ts'

const lab = resolve(process.argv[2])
const site = join(lab, 'site')
const docs = join(site, 'docs/content')
const cmd = (cwd: string, executable: string, ...args: string[]) =>
  execFileSync(executable, args, { cwd, encoding: 'utf8' }).trim()
const version = (name: string) =>
  JSON.parse(readFileSync(join('node_modules', name, 'package.json'), 'utf8'))
    .version as string
const files = readdirSync(docs, { recursive: true, encoding: 'utf8' })
  .filter((p) => p.endsWith('.md'))
  .sort()
const digest = createHash('sha256')
for (const file of files)
  digest.update(file + '\0').update(readFileSync(join(docs, file)))
const corpus = Object.fromEntries(
  languages.map((l) => [l, files.filter((p) => p.startsWith(l + '/')).length]),
)
assert.equal(files.length, 481)
assert.ok(Object.values(corpus).every((count) => count === 80))
function packageBytes(root: string) {
  const packages = JSON.parse(
    cmd(root, 'npm', 'pack', '--dry-run', '--offline', '--json', '--ignore-scripts'),
  ) as { size: number; unpackedSize: number; files: { path: string }[] }[]
  const [{ size, unpackedSize, files }] = Object.values(packages)
  assert.ok(!files.some((f) => /\.node$|\.wasm$|docs-cli|^bench\//.test(f.path)))
  return { archive: size, unpacked: unpackedSize }
}
const browser = await chromium.launch()
const data = {
  baseline: cmd(process.cwd(), 'git', 'rev-parse', '1728915'),
  site: cmd(site, 'git', 'rev-parse', 'HEAD'),
  config: createHash('sha256')
    .update(readFileSync(join(site, 'docs/.vitepress/config.ts')))
    .digest('hex'),
  corpus,
  pages: files.length,
  markdown: digest.digest('hex'),
  platform: process.platform,
  osRelease: release(),
  arch: process.arch,
  cpu: cpus()[0].model,
  cpus: cpus().length,
  available: availableParallelism(),
  ramBytes: totalmem(),
  node: process.version,
  bun: cmd(process.cwd(), 'bun', '--version'),
  npm: cmd(process.cwd(), 'npm', '--version'),
  rust: cmd(process.cwd(), 'rustc', '-Vv'),
  cargo: cmd(process.cwd(), 'cargo', '-V'),
  chromium: browser.version(),
  libraries: Object.fromEntries(
    [
      'typescript',
      'vite',
      'vue',
      '@vizejs/vite-plugin',
      '@vizejs/native',
      'minisearch',
      'shiki',
      'playwright',
    ].map((n) => [n, version(n)]),
  ),
  packages: {
    baseline: packageBytes(join(lab, 'original')),
    candidate: packageBytes(process.cwd()),
  },
  addon: statSync('target/release/docs.node').size,
  cli: statSync('target/release/docs-cli' + (process.platform === 'win32' ? '.exe' : ''))
    .size,
  wasm: statSync('target/wasm32-unknown-unknown/wasm/docs_query.wasm').size,
}
await browser.close()
writeFileSync(join(lab, 'environment.json'), JSON.stringify(data, null, 2) + '\n')
