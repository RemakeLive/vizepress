import { copyToClipboard } from 'client/app/composables/copyCode'

class FakeTextarea {
  value = ''
  selectionStart = -1
  selectionEnd = -1
  style: Record<string, string> = {}
  removed = false
  setAttribute() {}
  select() {}
  remove() {
    this.removed = true
  }
}

function stubDom(execCommand: () => boolean) {
  const element = new FakeTextarea()
  const focus = vi.fn()
  vi.stubGlobal('document', {
    createElement: () => element,
    activeElement: { focus },
    body: { appendChild() {} },
    getSelection: () => null,
    execCommand
  })
  vi.stubGlobal('navigator', {
    clipboard: {
      writeText: async () => {
        throw new Error('clipboard unavailable')
      }
    }
  })
  return { element, focus }
}

describe('copyToClipboard fallback', () => {
  afterEach(() => vi.unstubAllGlobals())

  test('reports failure when execCommand copy returns false', async () => {
    const { element } = stubDom(() => false)
    await expect(copyToClipboard('code')).resolves.toBe(false)
    expect(element.removed).toBe(true)
    expect(element.value).toBe('code')
  })

  test('reports success when execCommand copy returns true', async () => {
    const { element } = stubDom(() => true)
    await expect(copyToClipboard('code')).resolves.toBe(true)
    expect(element.removed).toBe(true)
  })

  test('cleans up the textarea when the fallback throws', async () => {
    const { element, focus } = stubDom(() => {
      throw new Error('no execCommand')
    })
    await expect(copyToClipboard('code')).resolves.toBe(false)
    expect(element.removed).toBe(true)
    expect(focus).toHaveBeenCalled()
  })

  test('reports success from the async clipboard API', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: async () => {} }
    })
    await expect(copyToClipboard('code')).resolves.toBe(true)
  })
})
