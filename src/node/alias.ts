import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Alias, AliasOptions } from 'vite'
import { packageNames } from './configDirectory.js'

const require = createRequire(import.meta.url)
const PKG_ROOT = resolve(fileURLToPath(import.meta.url), '../..')

export const DIST_CLIENT_PATH = resolve(PKG_ROOT, 'client')
export const APP_PATH = join(DIST_CLIENT_PATH, 'app')
export const SHARED_PATH = join(DIST_CLIENT_PATH, 'shared')
export const DEFAULT_THEME_PATH = join(DIST_CLIENT_PATH, 'theme-default')

// special virtual file. we can't directly import '/@siteData' because
// - it's not an actual file so we can't use tsconfig paths to redirect it
// - TS doesn't allow shimming a module that starts with '/'
export const SITE_DATA_ID = '@siteData'
export const SITE_DATA_REQUEST_PATH = '/' + SITE_DATA_ID

const vueRuntimePath = 'vue/dist/vue.runtime.esm-bundler.js'

export function resolveAliases(root: string, ssr: boolean): AliasOptions {
  const prefix = '^(?:' + packageNames.join('|') + ')'
  const aliases: Alias[] = [
    // Themes written for older releases sometimes use internal components.
    {
      find: new RegExp(prefix + '/dist/client/'),
      replacement: DIST_CLIENT_PATH.replaceAll('\\', '/') + '/',
    },
    ...Object.entries({
      '': 'index.js',
      '/client': 'index.js',
      '/theme': 'theme-default/index.js',
      '/theme-without-fonts': 'theme-default/without-fonts.js',
    }).map(([suffix, file]) => ({
      find: new RegExp(prefix + suffix + '$'),
      replacement: join(DIST_CLIENT_PATH, file),
    })),
  ]

  if (!ssr) {
    // Prioritize vue installed in project root and fallback to
    // the package runtime used by VizePress.
    // Only do this when not running SSR build, since `vue` needs to be
    // externalized during SSR
    let vuePath
    try {
      vuePath = require.resolve(vueRuntimePath, { paths: [root] })
    } catch (e) {
      vuePath = require.resolve(vueRuntimePath)
    }
    aliases.push({
      find: /^vue$/,
      replacement: vuePath,
    })
  }

  return aliases
}
