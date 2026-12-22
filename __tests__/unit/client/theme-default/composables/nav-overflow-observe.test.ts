import { effectScope } from 'vue'

vi.mock('@remakelive/vizepress', () => ({ inBrowser: true }))

class FakeElement {
  offsetWidth = 0
  scrollWidth = 0
  clientWidth = 0
  children: unknown[] = []
}

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = []
  observed = new Set<unknown>()
  constructor() {
    FakeResizeObserver.instances.push(this)
  }
  observe(el: unknown) {
    this.observed.add(el)
  }
  unobserve(el: unknown) {
    this.observed.delete(el)
  }
  disconnect() {
    this.observed.clear()
  }
}

describe('provideNavOverflow replaced targets', () => {
  test('unobserves a slot element when it is replaced or cleared', async () => {
    vi.stubGlobal('document', {})
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: true,
        media: '',
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        dispatchEvent: () => false
      }),
      addEventListener() {},
      removeEventListener() {}
    })
    vi.stubGlobal('Element', FakeElement)
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    vi.stubGlobal('requestAnimationFrame', () => 0)
    vi.stubGlobal('cancelAnimationFrame', () => {})

    const { provideNavOverflow } = await import(
      'client/theme-default/composables/nav-overflow'
    )
    const scope = effectScope()
    const controller = scope.run(() =>
      provideNavOverflow({ itemsKey: 'items' })
    )!
    const first = new FakeElement() as any
    const second = new FakeElement() as any

    controller.setItemEl(0, first)
    const observer = FakeResizeObserver.instances.at(-1)!
    expect(observer.observed.has(first)).toBe(true)

    controller.setItemEl(0, second)
    expect(observer.observed.has(first)).toBe(false)
    expect(observer.observed.has(second)).toBe(true)

    controller.setItemEl(0, null)
    expect(observer.observed.has(second)).toBe(false)

    scope.stop()
    vi.unstubAllGlobals()
  })
})
