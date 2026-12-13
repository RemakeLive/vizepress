// Build and install the exact archive that will be attached to the GitHub release.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import pkg from '../package.json' with { type: 'json' }

const version = pkg.version
assert.match(version, /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/)
const filename = pkg.name.slice(1).replace('/', '-') + '-' + version
const temp = await mkdtemp(join(tmpdir(), 'vizepress-release-'))
const output = resolve('release')
const archive = filename + '.tar.gz'
const npm = process.env.npm_execpath
assert.ok(npm, 'Run this script with npm run release:pack')

try {
  // The prepack hook type-checks and builds the package.
  execFileSync(
    process.execPath,
    [npm, 'pack', '--offline', '--pack-destination', temp],
    {
      stdio: 'inherit',
    },
  )
  await rename(join(temp, filename + '.tgz'), join(temp, archive))
  await writeFile(join(temp, 'package.json'), '{"private":true,"type":"module"}\n')
  execFileSync(
    process.execPath,
    [
      npm,
      'install',
      '--prefer-offline',
      '--no-audit',
      '--no-fund',
      'vue@' + pkg.devDependencies.vue,
      './' + archive,
    ],
    { cwd: temp, stdio: 'inherit' },
  )

  const cli = join(temp, 'node_modules', pkg.name, 'dist/cli.js')
  const info = execFileSync(process.execPath, [cli, '--version'], {
    cwd: temp,
    encoding: 'utf8',
  })
  assert.ok(info.includes(version))
  await mkdir(join(temp, 'docs/.vizepress'), { recursive: true })
  await writeFile(join(temp, 'docs/index.md'), '# VizePress archive test\n')
  await writeFile(
    join(temp, 'docs/.vizepress/config.ts'),
    "import { defineConfig } from '@remakelive/vizepress'\nexport default defineConfig({ title: 'Archive' })\n",
  )
  execFileSync(process.execPath, [cli, 'build', 'docs'], {
    cwd: temp,
    stdio: 'inherit',
  })
  assert.match(
    await readFile(join(temp, 'docs/.vizepress/dist/index.html'), 'utf8'),
    /VizePress archive test/,
  )

  const bytes = await readFile(join(temp, archive))
  const digest = createHash('sha256').update(bytes).digest('hex')
  await mkdir(output, { recursive: true })
  await writeFile(join(output, archive), bytes)
  await writeFile(join(output, archive + '.sha256'), digest + '  ' + archive + '\n')
  console.log('Verified', archive, digest)
} finally {
  await rm(temp, { recursive: true, force: true })
}
