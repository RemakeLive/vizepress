import assert from 'node:assert/strict'
import {
  mkdirSync,
  symlinkSync,
  writeFileSync,
  appendFileSync,
  readFileSync,
  readdirSync,
  openSync,
  closeSync,
} from 'node:fs'
import { resolve, join } from 'node:path'
import { spawnSync } from 'node:child_process'
const [dir, ...sizes] = process.argv.slice(2)
assert.ok(dir, 'Supply a new scratch directory')
const lab = resolve(dir)
mkdirSync(lab)
for (const size of (sizes.length ? sizes : ['1000', '5000', '10000']).map(Number)) {
  assert.ok(Number.isSafeInteger(size) && size > 1)
  const root = join(lab, String(size))
  mkdirSync(join(root, '.vitepress'), { recursive: true })
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir')
  writeFileSync(join(root, 'package.json'), '{"type":"module"}')
  writeFileSync(
    join(root, '.vitepress/config.ts'),
    "export default {title:'Scale',themeConfig:{search:{provider:'local'}},router:{prefetchLinks:'intent'}}",
  )
  const file = (i: number) => join(root, (i === 0 ? 'index' : 'page-' + i) + '.md')
  for (let i = 0; i < size; i++)
    writeFileSync(
      file(i),
      '# Article ' +
        i +
        '\n\n## Topic ' +
        i +
        '\n\nSome **static** content. [Home](./index.md)\n\n' +
        (i % 25 === 0 ? '```ts\nconst number: number = 42\n```\n' : ''),
    )
  for (const phase of ['cold', 'warm', 'edit']) {
    if (phase === 'edit') appendFileSync(file(size - 1), '\n\nScaleEditProbe\n')
    const id = size + '-' + phase
    const path = join(lab, id + '.json')
    const log = openSync(join(lab, id + '.log'), 'w')
    const env = { ...process.env }
    for (const k of Object.keys(env)) if (k.startsWith('VIZEDOCS_')) delete env[k]
    Object.assign(env, {
      VIZEDOCS_PROFILE: path,
      VIZEDOCS_WORKERS: '4',
      VIZEDOCS_CONTENT: '1',
      VIZEDOCS_COMPILER: '1',
      VIZEDOCS_OUTPUT: '1',
      VIZEDOCS_INCREMENTAL: 'scale-v1',
      VIZEDOCS_ADDON: resolve('target/release/docs.node'),
    })
    const start = performance.now()
    const result = spawnSync(process.execPath, [resolve('dist/cli.js'), 'build', root], {
      env,
      stdio: ['ignore', log, log],
    })
    const ms = Math.round(performance.now() - start)
    closeSync(log)
    assert.equal(result.status, 0, id + ' ' + result.signal)
    const { peakKiB, counters } = JSON.parse(readFileSync(path, 'utf8')) as {
      peakKiB: number
      counters: Record<string, number>
    }
    const dist = join(root, '.vitepress/dist')
    assert.equal(readdirSync(dist).filter((f) => f.endsWith('.html')).length, size + 1)
    const last = readFileSync(join(dist, 'page-' + (size - 1) + '.html'), 'utf8')
    assert.equal(last.includes('ScaleEditProbe'), phase === 'edit')
    assert.ok(last.includes('Article ' + (size - 1)))
    assert.equal(counters.staticArticles, size)
    if (phase !== 'cold') {
      assert.equal(counters.serverBundleHits, 1)
      assert.equal(counters.ssrCacheHits, phase === 'edit' ? size - 1 : size)
      if (phase === 'edit') assert.equal(counters.diskSearchHits, size - 1)
      if (phase === 'warm') assert.equal(counters.clientBundleHits, 1)
    }
    const row = { size, phase, ms, peakKiB, counters }
    appendFileSync(join(lab, 'scale.jsonl'), JSON.stringify(row) + '\n')
    console.log(id, ms, peakKiB)
  }
}
