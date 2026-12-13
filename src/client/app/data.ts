import siteData from '@siteData'
import { useDark, usePreferredDark } from '@vueuse/core'
import {
  computed,
  inject,
  readonly,
  ref,
  shallowRef,
  type InjectionKey,
  type Ref
} from 'vue'

import {
  APPEARANCE_KEY,
  createTitle,
  resolveSiteDataByRoute,
  type Route,
  type SiteData,
  type VizePressData
} from '../shared.js'

export const dataSymbol: InjectionKey<VizePressData> = Symbol()
export type { VizePressData, VizeDocsData, VitePressData } from '../shared.js'

// site data is a singleton
export const siteDataRef: Ref<SiteData> = shallowRef(
  readonly(siteData) as SiteData
)

// per-app data
export function initData(route: Route): VizePressData {
  const site = computed(() =>
    resolveSiteDataByRoute(
      siteDataRef.value,
      route.data.relativePath,
      route.data.filePath
    )
  )

  const appearance = site.value.appearance // fine with reactivity being lost here, config change triggers a restart
  const isDark =
    appearance === 'force-dark'
      ? ref(true)
      : appearance === 'force-auto'
        ? usePreferredDark()
        : appearance
          ? useDark({
              storageKey: APPEARANCE_KEY,
              initialValue: () => (appearance === 'dark' ? 'dark' : 'auto'),
              ...(typeof appearance === 'object' ? appearance : {})
            })
          : ref(false)

  return {
    site,
    theme: computed(() => site.value.themeConfig),
    page: computed(() => route.data),
    frontmatter: computed(() => route.data.frontmatter),
    params: computed(() => route.data.params),
    lang: computed(() => site.value.lang),
    dir: computed(() => route.data.frontmatter.dir || site.value.dir),
    localeIndex: computed(() => site.value.localeIndex || 'root'),
    title: computed(() => createTitle(site.value, route.data)),
    description: computed(
      () => route.data.description || site.value.description
    ),
    isDark
  }
}

export function useData<T = any>(): VizePressData<T> {
  const data = inject(dataSymbol)
  if (!data) {
    throw new Error('VizePress data is missing from the app')
  }
  return data
}
