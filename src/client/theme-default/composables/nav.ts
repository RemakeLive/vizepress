import { useMediaQuery, whenever } from '@vueuse/core'
import { inBrowser, useRoute } from '@remakelive/vizepress'
import type { DefaultTheme } from '@remakelive/vizepress/theme'
import {
  computed,
  effectScope,
  ref,
  shallowRef,
  toValue,
  watch,
  type EffectScope,
  type InjectionKey,
  type MaybeRefOrGetter
} from 'vue'

import { isActive } from '../../shared.js'
import { useData } from './data.js'

// module-scoped so Layout.vue can render the rest of the app inert while the
// screen (mobile drawer) is open, without threading props through VPNav
const isScreenOpen = ref(false)

// the button that toggles the screen — focus returns to it when the screen
// is closed with Escape
const screenTriggerEl = shallowRef<HTMLButtonElement | null>(null)

function openScreen() {
  isScreenOpen.value = true
}

function closeScreen() {
  isScreenOpen.value = false
}

function toggleScreen() {
  isScreenOpen.value ? closeScreen() : openScreen()
}

// The auto-close watchers are app-wide and must outlive any single
// component: a plain registration flag left them tied to the first
// caller's effect scope, so unmounting that component stopped them and a
// remount never re-registered (the flag was already set). A detached
// scope keeps them alive for the page lifetime, registered exactly once
// (the inBrowser check avoids leaking them across SSG renders).
let watcherScope: EffectScope | undefined

export function useNav() {
  if (inBrowser && !watcherScope) {
    watcherScope = effectScope(true)
    watcherScope.run(() => {
      // Close screen when the user resizes the window wider than tablet size.
      const isTablet = useMediaQuery('(min-width: 48rem)')
      whenever(isTablet, closeScreen)

      const route = useRoute()
      watch(() => route.path, closeScreen)
    })
  }

  return {
    isScreenOpen,
    screenTriggerEl,
    openScreen,
    closeScreen,
    toggleScreen
  }
}

// whether the theme shows a light/dark switch (guard shared by the inline
// switch, the `⋯` menu and the nav screen)
export function useAppearanceSwitch() {
  const { site } = useData()
  return computed(
    () =>
      !!site.value.appearance &&
      site.value.appearance !== 'force-dark' &&
      site.value.appearance !== 'force-auto'
  )
}

export function useNavItemLink(
  item: MaybeRefOrGetter<DefaultTheme.NavItemWithLink>
) {
  const route = useRoute()

  const href = computed(() => {
    const { link } = toValue(item)
    return typeof link === 'function' ? link(route.data) : link
  })

  const isActiveLink = computed(() => {
    const { activeMatch } = toValue(item)
    return isActive(
      route.data.relativePath,
      route.hash,
      activeMatch || href.value,
      !!activeMatch
    )
  })

  // exact match only — a broad activeMatch keeps the visual active state
  // without claiming aria-current
  const isCurrentLink = computed(() => {
    return isActive(route.data.relativePath, route.hash, href.value)
  })

  return { href, isActiveLink, isCurrentLink }
}

export interface NavExposedMethods {
  closeScreen: () => void
}

export const navInjectionKey: InjectionKey<NavExposedMethods> = Symbol('nav')

// true within the VPNavScreen subtree — shared components (VPMenuLink,
// VPMenuGroup, …) restyle themselves and close the screen on navigation
export const navScreenInjectionKey: InjectionKey<boolean> = Symbol('nav-screen')
