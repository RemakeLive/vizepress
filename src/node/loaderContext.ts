import { AsyncLocalStorage } from 'node:async_hooks'
import type { SiteConfig } from './siteConfig.js'

// Path loaders can be bundled separately from the CLI. Share the process
// context without adding a global declaration to the consumer's type scope.
export const loaderContext: typeof globalThis & {
  VITEPRESS_CONFIG?: SiteConfig
  VITEPRESS_LOADER_SITE?: AsyncLocalStorage<SiteConfig>
} = globalThis

// Separately bundled loaders need the same async context as the calling plugin.
export const loaderSite = loaderContext.VITEPRESS_LOADER_SITE ??= new AsyncLocalStorage<SiteConfig>()
