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
  const candidate = join(temp, archive)
  const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
  const before = digest(await readFile(candidate))
  for (const script of ['test:package-smoke', 'test:pack']) {
    execFileSync(process.execPath, [npm, 'run', script, '--', candidate], {
      stdio: 'inherit',
    })
  }
  const bytes = await readFile(candidate)
  assert.equal(digest(bytes), before, 'The release archive changed during validation')
  await mkdir(output, { recursive: true })
  await writeFile(join(output, archive), bytes)
  await writeFile(join(output, archive + '.sha256'), before + '  ' + archive + '\n')
  console.log('Verified', archive, before)
} finally {
  await rm(temp, { recursive: true, force: true })
}
