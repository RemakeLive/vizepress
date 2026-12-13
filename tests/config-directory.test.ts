import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test, type TestContext } from 'node:test'
import { installedPackage, projectLayout } from '../src/node/configDirectory.ts'

async function fixture(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), 'vizedocs-config-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const add = async (name: string) => {
    const path = join(root, name)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, 'export default {}')
    return path
  }
  return { root, add }
}

test('new sites prefer the TypeScript config and recognize a nested config', async (t) => {
  const { root, add } = await fixture(t)
  assert.equal(installedPackage(root), '@tiktools/vize-docs')
  assert.equal(projectLayout(root).directory, '.vizedocs')
  await add('.vizedocs/config.js')
  const config = await add('.vizedocs/config.ts')
  assert.equal(projectLayout(root).configPath, config)
  const index = await add('.vizedocs/config/index.ts')
  assert.equal(projectLayout(root).configPath, index)
})

test('existing configuration and themes take precedence over generated directories', async (t) => {
  const { root, add } = await fixture(t)
  await mkdir(join(root, '.vizedocs/cache'), { recursive: true })
  await add('.vitepress/theme/index.ts')
  assert.equal(projectLayout(root).directory, '.vitepress')
  const legacy = await add('.vitepress/config/index.mts')
  await add('.vizedocs/theme/index.ts')
  assert.deepEqual(projectLayout(root), { directory: '.vitepress', configPath: legacy })
  const native = await add('.vizedocs/config.mts')
  assert.deepEqual(projectLayout(root), { directory: '.vizedocs', configPath: native })
})

test('alias installations retain legacy defaults until a native project exists', async (t) => {
  const { root, add } = await fixture(t)
  await mkdir(join(root, 'node_modules'))
  await symlink(resolve('.'), join(root, 'node_modules/vitepress'), 'junction')
  assert.equal(installedPackage(root), 'vitepress')
  assert.equal(projectLayout(root).directory, '.vitepress')
  const configPath = await add('.vizedocs/config.ts')
  assert.deepEqual(projectLayout(root), { directory: '.vizedocs', configPath })
})

test('an unrelated VitePress install does not change the generated package name', async (t) => {
  const { root } = await fixture(t)
  const previous = join(root, 'node_modules/vitepress')
  await mkdir(previous, { recursive: true })
  await writeFile(join(previous, 'package.json'), '{"name":"vitepress"}')
  assert.equal(installedPackage(root), '@tiktools/vize-docs')
  assert.equal(projectLayout(root).directory, '.vizedocs')
})
