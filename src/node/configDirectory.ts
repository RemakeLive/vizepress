import { realpathSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const nativeDirectory = '.vizedocs'
export const legacyDirectory = '.vitepress'
const directories = [nativeDirectory, legacyDirectory] as const
type ConfigDirectory = (typeof directories)[number]

interface ProjectLayout {
  directory: ConfigDirectory
  configPath: string | undefined
}

// Only treat the alias as our own when both names refer to the same archive.
// An unrelated upstream installation must not change a generated import.
export function installedPackage(root: string): '@tiktools/vize-docs' | 'vitepress' {
  const require = createRequire(resolve(root, 'package.json'))
  try {
    const alias = require.resolve('vitepress/package.json')
    const own = fileURLToPath(new URL('../../package.json', import.meta.url))
    if (realpathSync(alias) === realpathSync(own)) return 'vitepress'
  } catch (error) {
    if (!(
      error instanceof Error &&
      'code' in error &&
      (error.code === 'MODULE_NOT_FOUND' ||
        error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED')
    ))
      throw error
  }
  return '@tiktools/vize-docs'
}

export function projectLayout(root: string): ProjectLayout {
  // A cache or old dist directory must never shadow a real config. Keep the
  // upstream extension order in legacy projects with multiple entry points.
  for (const directory of directories) {
    const extensions =
      directory === legacyDirectory
        ? ['js', 'ts', 'mjs', 'mts']
        : ['ts', 'mts', 'js', 'mjs']
    for (const ext of extensions) {
      for (const entry of ['config/index', 'config']) {
        const configPath = resolve(root, directory, entry + '.' + ext)
        if (statSync(configPath, { throwIfNoEntry: false })?.isFile())
          return { directory, configPath }
      }
    }
  }
  for (const subdir of ['theme', 'config', '']) {
    for (const directory of directories) {
      if (
        statSync(resolve(root, directory, subdir), {
          throwIfNoEntry: false,
        })?.isDirectory()
      )
        return { directory, configPath: undefined }
    }
  }
  return {
    directory: installedPackage(root) === 'vitepress' ? legacyDirectory : nativeDirectory,
    configPath: undefined,
  }
}
