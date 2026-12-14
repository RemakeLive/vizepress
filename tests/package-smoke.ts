// Verify a clean npm consumer with the Node version that invokes this script.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import pkg from '../package.json' with { type: 'json' }

const [archive, ...extra] = process.argv.slice(2)
assert.ok(archive && !extra.length, 'Usage: npm run test:package-smoke -- <archive>')
const npm = process.env.npm_execpath
assert.ok(npm, 'Run this script with npm run test:package-smoke')
const root = await mkdtemp(join(tmpdir(), 'vizepress-smoke-'))

try {
  await writeFile(join(root, 'package.json'), '{"private":true,"type":"module"}\n')
  execFileSync(process.execPath, [
    npm, 'install', '--engine-strict', '--prefer-offline', '--no-audit', '--no-fund',
    'vue@' + pkg.devDependencies.vue, resolve(archive),
  ], { cwd: root, stdio: 'inherit' })

  const cli = join(root, 'node_modules', pkg.name, 'dist/cli.js')
  const info = execFileSync(process.execPath, [cli, '--version'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.ok(info.includes(pkg.version))
  await mkdir(join(root, 'docs/.vizepress'), { recursive: true })
  await writeFile(join(root, 'docs/index.md'), '# VizePress archive test\n')
  await writeFile(join(root, 'docs/.vizepress/config.ts'),
    "import { defineConfig } from '@remakelive/vizepress'\nexport default defineConfig({ title: 'Archive' })\n")
  execFileSync(process.execPath, [cli, 'build', 'docs'], { cwd: root, stdio: 'inherit' })
  assert.match(await readFile(join(root, 'docs/.vizepress/dist/index.html'), 'utf8'),
    /VizePress archive test/)
  console.log('Clean npm install and build passed on Node', process.version)
} finally {
  await rm(root, { recursive: true, force: true })
}
