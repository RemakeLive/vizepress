import { siteDataRef } from 'client/app/data'
import { createRouter } from 'client/app/router'

vi.mock('client/app/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('client/app/utils')>()),
  inBrowser: true
}))

describe('browser navigation while a page is loading', () => {
  let current: URL

  beforeEach(() => {
    current = new URL('https://example.com/')
    const setUrl = (_state: unknown, _title: string, href?: string) => {
      if (href !== undefined) {
        current = new URL(href, current)
        vi.stubGlobal('location', current)
      }
    }

    vi.stubGlobal('location', current)
    vi.stubGlobal('history', {
      state: {},
      pushState: vi.fn(setUrl),
      replaceState: vi.fn(setUrl)
    })
    vi.stubGlobal('window', {
      scrollY: 0,
      scrollTo: vi.fn(),
      addEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    })
    vi.stubGlobal('HashChangeEvent', Event)
    vi.stubGlobal('document', {
      head: { querySelector: () => null },
      getElementById: () => null
    })
    siteDataRef.value = { ...siteDataRef.value, base: '/', cleanUrls: false }
  })

  afterEach(() => vi.unstubAllGlobals())

  test.each(['/guide.html', '/guide.html?mode=wide#section'])(
    'retains the pending page when the user navigates to %s',
    async (destination) => {
      let release!: () => void
      const pending = new Promise<void>((resolve) => {
        release = resolve
      })
      const loader = vi.fn(async () => {
        await pending
        return {
          default: { name: 'Guide' },
          __pageData: {
            relativePath: 'guide.md',
            filePath: 'guide.md',
            title: 'Guide',
            description: '',
            headers: [],
            frontmatter: {},
            lastUpdated: 0
          }
        }
      })
      const router = createRouter(loader)
      const first = router.go('/guide.html')
      await vi.waitFor(() => expect(loader).toHaveBeenCalledWith('/guide.html'))

      await router.go(destination)
      release()
      await first

      expect(loader).toHaveBeenCalledTimes(1)
      expect(router.route.path).toBe('/guide.html')
      expect(router.route.data.title).toBe('Guide')
      expect(router.route.query).toBe(current.search)
      expect(router.route.hash).toBe(current.hash)
      expect(current.pathname + current.search + current.hash).toBe(destination)
    }
  )
})
