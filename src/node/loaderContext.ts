import type { SiteConfig } from './siteConfig.js'

// Path loaders can be bundled separately from the CLI. Share the process
// context without adding a global declaration to the consumer's type scope.
export const loaderContext: typeof globalThis & {
  VITEPRESS_CONFIG?: SiteConfig
} = globalThis
