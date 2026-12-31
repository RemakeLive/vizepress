import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { outputPath } from '../src/libraries/outputPath.ts'
import { routeParam } from '../src/node/plugins/routeParam.ts'
import { sourcePath } from '../src/node/utils/sourcePath.ts'

test('a dynamic placeholder requires one nonempty segment', () => {
  assert.equal(routeParam({ slug: 'café-2.0' }, 'slug'), 'café-2.0')
  assert.throws(() => routeParam({}, 'slug'), /parameter: slug/)
  for (const slug of ['', '.', 'guide/start', 'guide\\start', 'a\nb', 'a\tb', 'a\rb', 'a\x1fb', 'a\x7fb']) {
    assert.throws(() => routeParam({ slug }, 'slug'), /parameter: slug/)
  }
})

test('virtual sources and generated files stay inside their roots', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'route-path-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const site = join(root, 'site')
  const other = join(root, 'site-copy')
  await mkdir(site)
  await mkdir(other)
  assert.equal(sourcePath(site, 'guide/a.md').file, join(site, 'guide/a.md'))
  assert.equal(outputPath(site, 'guide/a.html'), join(site, 'guide/a.html'))
  for (const validate of [sourcePath, outputPath]) {
    assert.throws(() => validate(site, site))
    assert.throws(() => validate(site, other))
  }
  await symlink(other, join(site, 'linked'), 'junction')
  assert.throws(() => sourcePath(site, 'linked/a.md'))
  assert.throws(() => outputPath(site, 'linked/a.html'))
})
