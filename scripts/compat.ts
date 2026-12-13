import { execFileSync } from 'node:child_process'
import { lstat, mkdir, realpath, symlink, unlink } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

// Simulate the named package in the test workspaces. Install the legacy name
// only for the sites that use it, so the init suite exercises the new layout.
const root = await realpath('.')
const aliases = [
  resolve('__tests__/node_modules/@remakelive/vizepress'),
  resolve('__tests__/base/node_modules/vitepress'),
  resolve('__tests__/e2e/node_modules/vitepress'),
]
const created: string[] = []
try {
  for (const alias of aliases) {
    const existing = await lstat(alias).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
    })
    if (existing) {
      if ((await realpath(alias)) !== root) throw Error('Unexpected fixture alias: ' + alias)
      continue
    }
    await mkdir(dirname(alias), { recursive: true })
    await symlink(root, alias, 'junction')
    created.push(alias)
  }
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
  await Promise.all(created.map((alias) => unlink(alias)))
}
