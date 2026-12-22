import { siteDataRef } from 'client/app/data'
import { createRouter, shouldHotReload } from 'client/app/router'
import type { PageDataPayload } from 'client/shared'


function pageModule(name: string) {
  return {
    default: { name },
    __pageData: {
      relativePath: `${name}.md`,
      filePath: `${name}.md`,
      title: name,
      description: '',
      headers: [],
      frontmatter: {},
      lastUpdated: 0,
      isNotFound: false
    }
  }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('shouldHotReload', () => {
  const payload = (path: string): PageDataPayload => ({
    path,
    pageData: pageModule('test').__pageData
  })

  test('matches index pages across url forms', () => {
    expect(shouldHotReload(payload('/guide/index.md'), '/guide/index.html', '/')).toBe(true)
    expect(shouldHotReload(payload('/guide/index.md'), '/guide/', '/')).toBe(true)
    expect(
      shouldHotReload(payload('/guide/index.md'), '/guide', '/', 'guide/index.md')
    ).toBe(true)
    expect(shouldHotReload(payload('/index.md'), '/index.html', '/')).toBe(true)
    expect(shouldHotReload(payload('/index.md'), '/', '/')).toBe(true)
    expect(shouldHotReload(payload('/index.md'), '/index', '/')).toBe(true)
  })

  test('matches plain pages with and without .html', () => {
    expect(shouldHotReload(payload('/guide/foo.md'), '/guide/foo.html', '/')).toBe(true)
    expect(shouldHotReload(payload('/guide/foo.md'), '/guide/foo', '/')).toBe(true)
  })

  test('strips a non-root base from the location', () => {
    expect(
      shouldHotReload(payload('/guide/index.md'), '/docs/guide/index.html', '/docs/')
    ).toBe(true)
    expect(
      shouldHotReload(payload('/index.md'), '/docs/index.html', '/docs/')
    ).toBe(true)
    expect(
      shouldHotReload(payload('/guide/foo.md'), '/docs/guide/foo', '/docs/')
    ).toBe(true)
  })

  test.each(['/guide', '/guide.html'])(
    'keeps sibling pages distinct at %s without a loaded page',
    (locationPath) => {
      expect(shouldHotReload(payload('/guide/index.md'), locationPath, '/')).toBe(false)
      expect(shouldHotReload(payload('/guide.md'), locationPath, '/')).toBe(true)
    }
  )

  test('uses loaded Markdown identity for aliases, even under a site base', () => {
    expect(
      shouldHotReload(payload('/guide/index.md'), '/docs/guide', '/docs/', 'guide/index.md')
    ).toBe(true)
    expect(
      shouldHotReload(payload('/guide.md'), '/docs/guide', '/docs/', 'guide/index.md')
    ).toBe(false)
    expect(
      shouldHotReload(payload('/guide/index.md'), '/docs/guide.html', '/docs/', 'guide.md')
    ).toBe(false)
    expect(
      shouldHotReload(payload('/guide.md'), '/docs/guide/', '/docs/', 'guide.md')
    ).toBe(true)
  })

  test('rejects other pages', () => {
    expect(shouldHotReload(payload('/guide/foo.md'), '/guide/bar.html', '/')).toBe(false)
    expect(shouldHotReload(payload('/guide/index.md'), '/other/', '/')).toBe(false)
  })
})

describe('createRouter stale navigations', () => {
  beforeEach(() => {
    ;(siteDataRef as any).value = { base: '/', cleanUrls: false }
  })

  test('a slow earlier navigation does not commit over a newer one', async () => {
    let releaseA!: () => void
    const gateA = new Promise<void>((resolve) => {
      releaseA = resolve
    })

    const router = createRouter(async (path) => {
      if (path === '/a.html') return pageModule('a') as any
      return pageModule('b') as any
    })
    const afterCalls: string[] = []
    router.onAfterRouteChange = (to: string) => {
      afterCalls.push(to)
    }
    router.onBeforePageLoad = async (to: string) => {
      if (to === '/a.html') await gateA
    }

    const first = router.go('/a')
    await tick()
    const second = router.go('/b')
    await second
    expect(router.route.path).toBe('/b.html')

    releaseA()
    await first
    expect(router.route.path).toBe('/b.html')
    expect(router.route.data.relativePath).toBe('b.md')
    expect(afterCalls).toEqual(['/b.html'])
  })

  test('an awaited after-page-load hook cannot commit over a newer page', async () => {
    let releaseA!: () => void
    let enteredA!: () => void
    const entered = new Promise<void>((resolve) => { enteredA = resolve })
    const gate = new Promise<void>((resolve) => { releaseA = resolve })
    const router = createRouter(async (path) =>
      pageModule(path.includes('/a') ? 'a' : 'b') as any
    )
    router.onAfterPageLoad = async (to) => {
      if (to === '/a.html') {
        enteredA()
        await gate
      }
    }

    const first = router.go('/a')
    await entered
    await router.go('/b')
    releaseA()
    await first
    expect(router.route.path).toBe('/b.html')
    expect(router.route.data.relativePath).toBe('b.md')
  })

  test('a cancelled navigation still blocks the stale one', async () => {
    let releaseA!: () => void
    const gateA = new Promise<void>((resolve) => {
      releaseA = resolve
    })
    const router = createRouter(async (path) =>
      pageModule(path.includes('a') ? 'a' : 'b') as any
    )
    router.onBeforeRouteChange = async (to: string) => {
      if (to === '/c.html') return false
    }
    router.onBeforePageLoad = async (to: string) => {
      if (to === '/a.html') await gateA
    }

    const first = router.go('/a')
    await tick()
    await router.go('/b')
    await router.go('/c')
    releaseA()
    await first

    expect(router.route.path).toBe('/b.html')
  })
})
