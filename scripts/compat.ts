import { execFileSync } from 'node:child_process'
import { lstat, mkdir, realpath, symlink, unlink } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

// Exercise unchanged fixture imports against this checkout. Refuse to pick
// up a separate vitepress package from a workspace or a previous install.
const alias = resolve('__tests__/node_modules/vitepress')
const existed = await lstat(alias).catch((error: NodeJS.ErrnoException) => {
  if (error.code !== 'ENOENT') throw error
})
await mkdir(dirname(alias), { recursive: true })
if (!existed) await symlink(process.cwd(), alias, 'junction')
try {
  if ((await realpath(alias)) !== (await realpath('.')))
    throw Error('Unexpected fixture alias: ' + alias)
  const executable = resolve('node_modules/vitest/vitest.mjs')
  for (const suite of ['unit', 'init', 'base', 'dev', 'build']) {
    const env = { ...process.env }
    delete env.VITE_TEST_BUILD
    if (suite === 'build') env.VITE_TEST_BUILD = '1'
    const unit = suite === 'unit'
    const cwd = unit
      ? process.cwd()
      : resolve('__tests__', suite === 'dev' || suite === 'build' ? 'e2e' : suite)
    const args = unit ? ['-c', '__tests__/unit/vitest.config.ts'] : []
    execFileSync(process.execPath, [executable, 'run', ...args], {
      cwd,
      stdio: 'inherit',
      env,
    })
  }
} finally {
  if (!existed) await unlink(alias)
}
