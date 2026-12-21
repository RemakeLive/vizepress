export { loadEnv, type Plugin } from 'vite'
export * from './build/build.js'
export * from './config.js'
export * from './contentLoader.js'
export type { DefaultTheme } from './defaultTheme.js'
export * from './init/init.js'
export {
  createMarkdownRenderer,
  disposeMdItInstance,
  mergeMarkdownLocales,
  type MarkdownOptions,
  type MarkdownRenderer,
  type ThemeOptions
} from './markdown/markdown.js'
export {
  defineRoutes,
  type ResolvedRouteConfig,
  type RouteModule
} from './plugins/dynamicRoutesPlugin.js'
export { defineLoader, type LoaderModule } from './plugins/staticDataPlugin.js'
export * from './postcss/isolateStyles.js'
export * from './serve/serve.js'
export * from './server.js'
export * from './utils/getGitTimestamp.js'

// shared types
export type {
  HeadConfig,
  Header,
  MarkdownLocaleOptions,
  SiteData
} from '../../types/shared.js'
