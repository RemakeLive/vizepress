import type { EnhanceAppContext } from './dist/client/index.js'
import type { DefineComponent } from 'vue'

import type { DefaultTheme } from './types/default-theme.js'

export type { DefaultTheme } from './types/default-theme.js'

declare const theme: {
  Layout: DefineComponent
  enhanceApp: (ctx: EnhanceAppContext) => void
}

export default theme

export declare const useLayout: () => DefaultTheme.Layout
export declare const useLocalNav: () => DefaultTheme.DocLocalNav
export declare const useSidebar: () => DefaultTheme.DocSidebar

export * from './dist/client/theme-default/components.js'

declare module 'vue' {
  interface GlobalComponents {
    Badge: typeof import('./dist/client/theme-default/components.js').VPBadge
  }
}
