import type { Component, InjectionKey } from 'vue'
import {
  createStaticVNode,
  h,
  inject,
  markRaw,
  nextTick,
  reactive,
  readonly
} from 'vue'

import type { Awaitable, PageData, PageDataPayload, Route } from '../shared.js'
import {
  notFoundPageData,
  safeDecodeURIComponent,
  treatAsHtml
} from '../shared.js'
import { siteDataRef } from './data.js'
import { getScrollOffset, inBrowser, runtimeBase, withBase } from './utils.js'

export interface Router {
  /**
   * Current route.
   */
  route: Route
  /**
   * Navigate to a new URL.
   */
  go: (
    to: string,
    options?: {
      // @internal
      initialLoad?: boolean
      // Whether to replace the current history entry.
      replace?: boolean
    }
  ) => Promise<void>
  /**
   * Called before the route changes. Return `false` to cancel the navigation.
   */
  onBeforeRouteChange?: (to: string) => Awaitable<void | boolean>
  /**
   * Called before the page component is loaded (after the history state is
   * updated). Return `false` to cancel the navigation.
   */
  onBeforePageLoad?: (to: string) => Awaitable<void | boolean>
  /**
   * Called after the page component is loaded (before the page component is updated).
   */
  onAfterPageLoad?: (to: string) => Awaitable<void>
  /**
   * Called after the route changes.
   */
  onAfterRouteChange?: (to: string) => Awaitable<void>
}

export const RouterSymbol: InjectionKey<Router> = Symbol()

// we are just using URL to parse the pathname and hash - the base doesn't
// matter and is only passed to support same-host hrefs
const fakeHost = 'http://a.com'

const getDefaultRoute = (): Route => ({
  path: '/',
  hash: '',
  query: '',
  component: null,
  data: notFoundPageData
})

interface PageModule {
  __pageData: PageData
  default: Component
}

export function createRouter(
  loadPageModule: (path: string) => Awaitable<PageModule | null>,
  fallbackComponent?: Component
): Router {
  const route = reactive(getDefaultRoute())

  // Only a replacement page load supersedes pending page work. Same-page
  // navigation can update the URL without starting another load.
  let navigationSeq = 0

  const router: Router = {
    route,
    async go(href, options) {
      const { hash } = new URL(href, fakeHost)
      const hasTextFragment =
        inBrowser && document.fragmentDirective && hash.includes(':~:')
      href = normalizeHref(href)
      if ((await router.onBeforeRouteChange?.(href)) === false) return
      const shouldLoad =
        !inBrowser || changeRoute(href, { ...options, hasTextFragment })
      const navSeq = shouldLoad ? ++navigationSeq : navigationSeq
      if (shouldLoad) {
        await loadPage(href, {
          initialLoad: !!options?.initialLoad,
          navSeq
        })
      }
      if (navSeq !== navigationSeq) return
      if (hasTextFragment) {
        // this will create a new history entry, but that's almost unavoidable
        location.hash = hash
      }
      syncRouteQueryAndHash()
      await router.onAfterRouteChange?.(href)
    }
  }

  let latestPendingPath: string | null = null

  async function loadPage(
    href: string,
    {
      scrollPosition = 0,
      isRetry = false,
      initialLoad = false,
      navSeq = ++navigationSeq
    } = {}
  ) {
    if ((await router.onBeforePageLoad?.(href)) === false) return
    if (navSeq !== navigationSeq) return

    // The mount override belongs only to the initial relative 404. Leaving
    // it in place redirects later pages' relative links and heading anchors.
    if (inBrowser && !initialLoad) {
      document.head.querySelector('base[data-vp-404-base]')?.remove()
    }
    const targetLoc = new URL(href, fakeHost)
    const pendingPath = (latestPendingPath = targetLoc.pathname)

    try {
      // A static host can serve the rendered 404.md at any missing URL.
      // Hydrate its component while keeping the requested location.
      const custom404 =
        inBrowser &&
        initialLoad &&
        document.getElementById('app')?.hasAttribute('data-vp-404')
      const page = await loadPageModule(
        custom404 ? runtimeBase() + '404.html' : pendingPath
      )
      if (!page) throw new Error(`Page not found: ${pendingPath}`)

      if (latestPendingPath === pendingPath && navSeq === navigationSeq) {
        latestPendingPath = null

        const { default: comp, __pageData } = page
        if (!comp) throw new Error(`Invalid route component: ${comp}`)

        await router.onAfterPageLoad?.(href)
        if (navSeq !== navigationSeq) return

        route.path = inBrowser ? pendingPath : withBase(pendingPath)
        const block = comp as { __vdNodes?: number; __vdHtml?: string }
        route.component = markRaw(
          typeof __VD_CONTENT__ !== 'undefined' &&
            __VD_CONTENT__ &&
            typeof block.__vdNodes === 'number' &&
            typeof block.__vdHtml === 'string'
            ? {
                name: __pageData.relativePath,
                render: () =>
                  h('div', [
                    createStaticVNode(block.__vdHtml!, block.__vdNodes!)
                  ])
              }
            : comp
        )
        route.data = import.meta.env.PROD
          ? markRaw(__pageData)
          : (readonly(__pageData) as PageData)
        syncRouteQueryAndHash(inBrowser ? location : targetLoc)

        if (inBrowser) {
          nextTick(() => {
            if (navSeq !== navigationSeq) return
            let actualPathname =
              runtimeBase() +
              __pageData.relativePath.replace(/(?:(^|\/)index)?\.md$/, '$1')

            if (!siteDataRef.value.cleanUrls && !actualPathname.endsWith('/')) {
              actualPathname += '.html'
            }

            // A same-page navigation may have updated query/hash during loading.
            const { pathname, search, hash } = location
            if (!custom404 && actualPathname !== pathname) {
              history.replaceState({}, '', actualPathname + search + hash)
            }

            if (!initialLoad) scrollTo(hash, scrollPosition)
          })
        }
      }
    } catch (err: any) {
      if (
        !/fetch|Page not found/.test(err.message) &&
        !/^\/404(\.html|\/)?$/.test(href)
      ) {
        console.error(err)
      }

      // retry on fetch fail: the page to hash map may have been invalidated
      // because a new deploy happened while the page is open. Try to fetch
      // the updated pageToHash map and fetch again.
      if (navSeq !== navigationSeq) return

      if (!isRetry) {
        try {
          const res = await fetch(runtimeBase() + 'hashmap.json')
          ;(window as any).__VP_HASH_MAP__ = await res.json()
          await loadPage(href, {
            scrollPosition,
            isRetry: true,
            initialLoad,
            navSeq
          })
          return
        } catch (e) {}
      }

      if (latestPendingPath === pendingPath && navSeq === navigationSeq) {
        latestPendingPath = null
        route.path = inBrowser ? pendingPath : withBase(pendingPath)
        route.component = fallbackComponent ? markRaw(fallbackComponent) : null
        const relativePath = inBrowser
          ? route.path
              .replace(/(^|\/)$/, '$1index')
              .replace(/(\.html)?$/, '.md')
              .slice(runtimeBase().length)
          : '404.md'
        route.data = { ...notFoundPageData, relativePath }
        syncRouteQueryAndHash(inBrowser ? location : targetLoc)
      }
    }
  }

  function syncRouteQueryAndHash(
    loc: { search: string; hash: string } = inBrowser
      ? location
      : { search: '', hash: '' }
  ) {
    route.query = loc.search
    route.hash = safeDecodeURIComponent(loc.hash)
  }

  if (inBrowser) {
    if (history.state === null) history.replaceState({}, '')
    window.addEventListener(
      'click',
      (e) => {
        if (
          e.defaultPrevented ||
          !(e.target instanceof Element) ||
          e.target.closest('button') || // temporary fix for docsearch action buttons
          e.button !== 0 ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          e.metaKey
        ) {
          return
        }

        const link = e.target.closest<HTMLAnchorElement | SVGAElement>('a')
        const url = link && getRoutableLinkUrl(link)
        if (url) {
          e.preventDefault()
          router.go(url.href)
        }
      },
      { capture: true }
    )

    window.addEventListener('popstate', async (e) => {
      if (e.state === null) return
      const href = normalizeHref(location.href)
      const navSeq = ++navigationSeq
      await loadPage(href, {
        scrollPosition: e.state.scrollPosition || 0,
        navSeq
      })
      if (navSeq !== navigationSeq) return
      syncRouteQueryAndHash()
      await router.onAfterRouteChange?.(href)
    })

    window.addEventListener('hashchange', (e) => {
      e.preventDefault()
      syncRouteQueryAndHash()
    })
  }

  handleHMR(route)

  return router
}

export function useRouter(): Router {
  const router = inject(RouterSymbol)
  if (!router) throw new Error('useRouter() is called without provider.')
  return router
}

export function useRoute(): Route {
  return useRouter().route
}

export function scrollTo(hash: string, scrollPosition = 0) {
  if (!hash || scrollPosition) {
    window.scrollTo(0, scrollPosition)
    return
  }

  let target: HTMLElement | null = null
  try {
    target = document.getElementById(safeDecodeURIComponent(hash).slice(1))
  } catch (e) {
    console.warn(e)
  }
  if (!target) return

  const scrollToTarget = () => {
    if (siteDataRef.value.scrollOffset === undefined) {
      target.scrollIntoView({ block: 'start' })
    } else {
      window.scrollTo(
        0,
        window.scrollY + target.getBoundingClientRect().top - getScrollOffset()
      )
    }

    // focus the target element for better accessibility
    target.focus({ preventScroll: true })

    // return if focus worked
    if (document.activeElement === target) return

    // element has tabindex already, likely not focusable
    // because of some other reason, bail out
    if (target.hasAttribute('tabindex')) return

    const restoreTabindex = () => {
      target.removeAttribute('tabindex')
      target.removeEventListener('blur', restoreTabindex)
    }

    // temporarily make the target element focusable
    target.setAttribute('tabindex', '-1')
    target.addEventListener('blur', restoreTabindex)

    // try to focus again
    target.focus({ preventScroll: true })

    // remove tabindex and event listener if focus still not worked
    if (document.activeElement !== target) restoreTabindex()
  }

  requestAnimationFrame(scrollToTarget)
}

/**
 * Resolves the URL of a link the router handles on the client side, or `null`
 * if it's left to the browser (explicit `target`, `download`, `.vp-raw`,
 * other origins, non-html files).
 */
export function getRoutableLinkUrl(
  link: HTMLAnchorElement | SVGAElement
): URL | null {
  if (
    link.closest('.vp-raw') ||
    link.hasAttribute('download') ||
    link.hasAttribute('target')
  ) {
    return null
  }

  const href =
    link.getAttribute('href') ??
    (link instanceof SVGAElement ? link.getAttribute('xlink:href') : null)
  if (href == null) return null

  const url = new URL(href, link.baseURI)
  return url.origin === location.origin && treatAsHtml(url.pathname)
    ? url
    : null
}

function handleHMR(route: Route): void {
  // update route.data on HMR updates of active page
  if (import.meta.hot) {
    // hot reload pageData
    import.meta.hot.on('vitepress:pageData', (payload: PageDataPayload) => {
      const activePage =
        route.component && !route.data.isNotFound
          ? route.data.relativePath
          : undefined
      if (shouldHotReload(payload, location.pathname, runtimeBase(), activePage)) {
        route.data = payload.pageData
      }
    })
  }
}

function rootRelativePath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`
}

export function shouldHotReload(
  payload: PageDataPayload,
  locationPath: string = location.pathname,
  base: string = runtimeBase(),
  activePage?: string
): boolean {
  const sourcePath = rootRelativePath(payload.path)
  // The active module is authoritative, including when the loader fell
  // back between a flat page and its directory alias.
  if (activePage) return sourcePath === rootRelativePath(activePage)

  const basePrefix = base.replace(/\/$/, '')
  let urlPath = locationPath
  if (
    basePrefix &&
    (urlPath === basePrefix || urlPath.startsWith(`${basePrefix}/`))
  ) {
    urlPath = urlPath.slice(basePrefix.length)
  }
  const routePath = safeDecodeURIComponent(
    rootRelativePath(urlPath.replace(/\.html$/, ''))
  )
  return sourcePath === routePath.replace(/\/$/, '/index') + '.md'
}

function normalizeHref(href: string): string {
  const url = new URL(href, fakeHost)
  url.pathname = url.pathname.replace(/(^|\/)index(\.html)?$/, '$1')
  // ensure correct deep link so page refresh lands on correct files
  if (siteDataRef.value.cleanUrls) {
    url.pathname = url.pathname.replace(/\.html$/, '')
  } else if (!url.pathname.endsWith('/') && !url.pathname.endsWith('.html')) {
    url.pathname += '.html'
  }
  return url.pathname + url.search + url.hash.split(':~:')[0]
}

function changeRoute(
  href: string,
  { initialLoad = false, replace = false, hasTextFragment = false } = {}
): boolean {
  const loc = normalizeHref(location.href)
  const nextUrl = new URL(href, location.origin)
  const currentUrl = new URL(loc, location.origin)

  if (href === loc) {
    if (!initialLoad) {
      if (!hasTextFragment) scrollTo(nextUrl.hash)
      return false
    }
  } else {
    if (replace) {
      history.replaceState({}, '', href)
    } else {
      // save scroll position before changing URL
      history.replaceState({ scrollPosition: window.scrollY }, '')
      history.pushState({}, '', href)
    }

    if (nextUrl.pathname === currentUrl.pathname) {
      // scroll between hash anchors on the same page, avoid duplicate entries
      if (nextUrl.hash !== currentUrl.hash) {
        window.dispatchEvent(
          new HashChangeEvent('hashchange', {
            oldURL: currentUrl.href,
            newURL: nextUrl.href
          })
        )
        if (!hasTextFragment) scrollTo(nextUrl.hash)
      }

      return false
    }
  }

  return true
}
