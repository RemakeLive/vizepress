// vite/client rather than vitepress/client: the .vue declaration emit runs
// outside a project and cannot resolve self-references, and client.d.ts would
// pull the built dist into the program, clashing with the sources
/// <reference types="vite/client" />

declare const __VP_HASH_MAP__: Record<string, string>
declare const __VD_INTENT__: boolean
declare const __VD_CONTENT__: boolean
declare const __VP_LOCAL_SEARCH__: boolean
declare const __ALGOLIA__: boolean
declare const __CARBON__: boolean
declare const __VUE_PROD_DEVTOOLS__: boolean
declare const __ASSETS_DIR__: string
declare const __ASSETS_BASE__: string

declare module '@siteData' {
  import type { SiteData } from '@tiktools/vize-docs'
  const data: SiteData
  export default data
}

declare module '@projectComponents' {
  import type { Component } from 'vue'
  const components: Record<string,Component>
  export default components
}

declare module '@theme/index' {
  import type { Theme } from '@tiktools/vize-docs'
  const theme: Theme
  export default theme
}

declare module '@localSearchIndex' {
  type QueryEngine = import('./theme-default/support/native-search').QueryEngine
  const data: Record<
    string,
    {
      (): Promise<{ default: string | (() => Promise<QueryEngine>) }>
      preview?: () => Promise<{ default: Record<string, string>; base?: string }>
    }
  >
  export default data
}
