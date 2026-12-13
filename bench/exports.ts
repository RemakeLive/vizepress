// Run outside the timed series. The application's production configuration
// does not enable this fork's optional Markdown feed.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, realpathSync } from 'node:fs'
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'

const lab = resolve(process.argv[2])
const site = join(lab, 'site')
assert.equal(readFileSync(join(site, 'node_modules/.vizedocs-lab'), 'utf8'), 'disposable')
assert.equal(realpathSync(join(site, 'node_modules/vitepress')), realpathSync('.'))
const file = join(site, 'docs/.vitepress/config.ts')
const original = readFileSync(file, 'utf8')
const root = join(site, 'dist/docs')
const config = original.replace(
  'export default defineConfig({',
  'export default defineConfig({\n  markdownExports: true,',
)
assert.notEqual(config, original)
const summaries = []
try {
  writeFileSync(file, config)
  for (const mode of ['control', 'both']) {
    const profile = join(lab, 'exports-' + mode + '.json')
    execFileSync(process.execPath, [resolve('dist/cli.js'), 'build', 'docs'], {
      cwd: site,
      stdio: 'inherit',
      env: {
        ...process.env,
        VIZEDOCS_PROFILE: profile,
        VIZEDOCS_NATIVE: mode,
        VIZEDOCS_ADDON: resolve('target/release/docs.node'),
        VIZEDOCS_WASM: resolve('target/wasm32-unknown-unknown/wasm/docs_query.wasm'),
      },
    })
    const counters = (
      JSON.parse(readFileSync(profile, 'utf8')) as { counters: Record<string, number> }
    ).counters
    if (mode === 'both') {
      assert.equal(counters.nativePages, 54)
      assert.equal(counters.nativeIndexCalls, 1)
    }
    const pages = readdirSync(join(root, 'markdown'), {
      recursive: true,
      encoding: 'utf8',
    })
      .filter((f) => f.endsWith('.md'))
      .sort()
    assert.equal(pages.length, 480)
    assert.ok(!pages.includes('index.md'))
    const digest = createHash('sha256')
    for (const path of [...pages.map((p) => 'markdown/' + p), 'llms.md', 'search.json']) {
      digest.update(path + '\0').update(readFileSync(join(root, path)))
    }
    assert.equal(
      (JSON.parse(readFileSync(join(root, 'search.json'), 'utf8')) as unknown[]).length,
      pages.length,
    )
    summaries.push({ mode, pages: pages.length, sha256: digest.digest('hex') })
  }
  assert.equal(summaries[0].sha256, summaries[1].sha256)
  writeFileSync(join(lab, 'exports.json'), JSON.stringify(summaries, null, 2) + '\n')
} finally {
  writeFileSync(file, original)
}
