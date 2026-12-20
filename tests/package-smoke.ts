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
  for (const [packageName, command] of [
    [pkg.name, 'vizepress'],
    ['vitepress', 'vitepress'],
  ] as const) {
    const consumer = join(root, command)
    const config = join(consumer, 'docs', '.' + command)
    await mkdir(config, { recursive: true })
    await writeFile(join(consumer, 'package.json'), JSON.stringify({
      private: true,
      type: 'module',
      dependencies: {
        vue: pkg.devDependencies.vue,
        [packageName]: 'file:' + resolve(archive),
      },
    }))
    execFileSync(process.execPath, [
      npm, 'install', '--engine-strict', '--prefer-offline', '--no-audit', '--no-fund',
    ], { cwd: consumer, stdio: 'inherit' })

    const cli = join(consumer, 'node_modules', packageName, pkg.bin[command])
    const info = execFileSync(process.execPath, [cli, '--version'], {
      cwd: consumer,
      encoding: 'utf8',
    })
    assert.ok(info.includes(pkg.version))
    await writeFile(join(consumer, 'docs/index.md'), '# VizePress archive test\n')
    await writeFile(join(config, 'config.ts'),
      `import { defineConfig } from '${packageName}'\nexport default defineConfig({ title: 'Archive' })\n`)
    execFileSync(process.execPath, [cli, 'build', 'docs'], { cwd: consumer, stdio: 'inherit' })
    assert.match(await readFile(join(config, 'dist/index.html'), 'utf8'), /VizePress archive test/)
    console.log('Clean npm install and build passed for', packageName, 'on Node', process.version)
  }
} finally {
  await rm(root, { recursive: true, force: true })
}
