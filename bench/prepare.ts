import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const [lab, source] = process.argv.slice(2).map((p) => resolve(p))
assert.ok(
  lab && source && !existsSync(lab),
  'Choose a new directory and a local TikTools git repository',
)
const site = resolve(lab, 'site')
const original = resolve(lab, 'original')
const root = process.cwd()
const run = (cwd: string, command: string, ...args: string[]) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' })
mkdirSync(lab, { recursive: true })
run(lab, 'git', 'clone', '--quiet', '--no-hardlinks', '--no-checkout', source, site)
run(
  site,
  'git',
  'sparse-checkout',
  'set',
  'docs',
  'scripts/lib',
  'src/web',
  'src/automation/contracts/generated',
)
run(
  site,
  'git',
  'checkout',
  '--quiet',
  '--detach',
  '8c61921e529b99ece38fdf3d0b2dabea3e639489',
)
run(
  root,
  'git',
  'archive',
  '--output=' + resolve(lab, 'original.tar'),
  '172891561ee9de86b01ba978bcff84af08f0e8a9',
)
mkdirSync(original)
run(original, 'tar', 'xf', '../original.tar')
run(original, 'git', 'apply', resolve('bench/baseline.patch'))
cpSync('src/node/profile.ts', resolve(original, 'src/node/profile.ts'))
symlinkSync(resolve('node_modules'), resolve(original, 'node_modules'), 'dir')
run(original, 'npm', 'run', 'build')
mkdirSync(resolve(site, 'node_modules'))
symlinkSync(resolve('node_modules/vue'), resolve(site, 'node_modules/vue'), 'dir')
prepareSite(site)
function prepareSite(site: string) {
  const file = resolve(site, 'docs/.vitepress/config.ts')
  const config = readFileSync(file, 'utf8')
  // The site's legacy sync hook intentionally omits @include bodies and
  // async Shiki output. Keep it for these pages in every candidate.
  const updated = config
    .replace(
      'import { renderDocSearch }',
      'import { renderDocSearch, indexableDocument }',
    )
    .replace(
      '_render: renderDocSearch,',
      `_render: renderDocSearch,
      _rendered: (html: string, frontmatter: Record<string, unknown>, source: string) =>
        /@include:|\x60\x60\x60|~~~|^<<</m.test(source) ? undefined : indexableDocument(frontmatter) ? html : '',`,
    )
  assert.ok(updated.includes('_rendered:'))
  writeFileSync(file, updated)
  writeFileSync(resolve(site, 'node_modules/.vizedocs-lab'), 'disposable')
}
