import { effectScope, nextTick } from 'vue'

vi.mock('@remakelive/vizepress', async () => {
  const { reactive } = await import('vue')
  const route = reactive({ path: '/' })
  return {
    inBrowser: true,
    useRoute: () => route,
    useData: () => ({}),
    __route: route
  }
})

describe('useNav auto-close watchers', () => {
  test('still closes the screen on navigation after the first caller unmounts and remounts', async () => {
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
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

    const vp = (await import('@remakelive/vizepress')) as any
    const { useNav } = await import('client/theme-default/composables/nav')

    // first caller mounts, then unmounts (its scope stops)
    const first = effectScope()
    first.run(() => useNav())
    first.stop()

    // a later caller remounts; navigation must still auto-close the screen
    const second = effectScope()
    const nav = second.run(() => useNav())!
    nav.openScreen()
    expect(nav.isScreenOpen.value).toBe(true)

    vp.__route.path = '/next-page'
    await nextTick()
    await nextTick()
    expect(nav.isScreenOpen.value).toBe(false)

    second.stop()
    vi.unstubAllGlobals()
  })
})
