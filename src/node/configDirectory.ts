import { realpathSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const nativeDirectory = '.vizepress'
export const legacyDirectory = '.vitepress'
const previousDirectory = '.vizedocs'
const directories = [nativeDirectory, previousDirectory, legacyDirectory] as const
const nativePackage = '@remakelive/vizepress'
const previousPackage = '@tiktools/vize-docs'
const legacyPackage = 'vitepress'
export const packageNames = [nativePackage, previousPackage, legacyPackage] as const
type ConfigDirectory = (typeof directories)[number]

interface ProjectLayout {
  directory: ConfigDirectory
  configPath: string | undefined
}

// Recognize only aliases resolving to this installation. A separate
// upstream dependency must never change a new project's scaffold.
export function installedPackage(root: string): (typeof packageNames)[number] {
  const require = createRequire(resolve(root, 'package.json'))
  const own = realpathSync(fileURLToPath(new URL('../../package.json', import.meta.url)))
  for (const name of packageNames) {
    try {
      if (realpathSync(require.resolve(name + '/package.json')) === own) return name
    } catch (error) {
      if (!(
        error instanceof Error &&
        'code' in error &&
        (error.code === 'MODULE_NOT_FOUND' ||
          error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED')
      ))
        throw error
    }
  }
  return nativePackage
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
  const name = installedPackage(root)
  return {
    directory:
      name === legacyPackage
        ? legacyDirectory
        : name === previousPackage
          ? previousDirectory
          : nativeDirectory,
    configPath: undefined,
  }
}
