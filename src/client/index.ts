// exports in this file are exposed to themes and md files via '@remakelive/vizepress'
// so the user can do `import { useRoute, useData } from '@remakelive/vizepress'`

// generic types
export type { Router } from './app/router.js'
export type { Route, VizePressData, VizeDocsData, VitePressData } from './shared.js'

// theme types
export type { EnhanceAppContext, Theme } from './app/theme.js'

// shared types
import type { PageData } from '../../types/shared.js'
export type { HeadConfig, Header, PageData, SiteData } from '../../types/shared.js'

// components
import { ClientOnly } from './app/components/ClientOnly.js'
import { Content } from './app/components/Content.js'

// composables
export { useIcon } from './app/composables/icon.js'
export { dataSymbol, useData } from './app/data.js'
export { useRoute, useRouter } from './app/router.js'

// utilities
export {
  _escapeHtml,
  defineClientComponent,
  getScrollOffset,
  inBrowser,
  onContentUpdated,
  withBase
} from './app/utils.js'

// components
export { ClientOnly, Content }

declare module 'vue' {
  interface GlobalComponents {
    ClientOnly: typeof ClientOnly
    Content: typeof Content
  }

  interface ComponentCustomProperties {
    $frontmatter: PageData['frontmatter']
    $params: PageData['params']
  }
}
