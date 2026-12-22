import { highlight } from 'node/markdown/plugins/highlight'

describe('node/markdown/plugins/highlight', () => {
  test('passes color replacements through markdown options', async () => {
    const [render, dispose] = await highlight(
      { light: 'github-light', dark: 'github-dark' },
      {
        colorReplacements: {
          'github-light': {
            '#005cc5': '#000000'
          }
        }
      }
    )

    try {
      const html = await render('const a = 1', 'js', '')

      expect(html).toContain('--shiki-light:#000000')
      expect(html).toContain('--shiki-dark:#79B8FF')
      expect(html).not.toContain('--shiki-light:#005CC5')
    } finally {
      dispose()
    }
  })
})

test('keeps c++/c# language tokens and quoted attr whitespace intact', async () => {
  const metas: string[] = []
  const [render, dispose] = await highlight('github-light', {
    highlightCache: false,
    codeTransformers: [
      {
        name: 'capture-meta',
        pre() {
          metas.push(
            (
              this as {
                options?: { meta?: { __raw?: string } }
              }
            ).options?.meta?.__raw ?? ''
          )
        }
      }
    ]
  })
  try {
    // attached meta is split off the full c++/c# token, not left as `++`/`#`
    await render('int main() {}', 'c++{1}', '')
    expect(metas.at(-1)).toBe('{1}')

    await render('var x = 1', 'c#', '{1}')
    expect(metas.at(-1)).toBe('{1}')

    // whitespace (including tabs) inside quoted attrs is preserved verbatim
    await render('let a = 1', 'js', '{1} data-note="a  b\tc"')
    expect(metas.at(-1)).toBe('{1} data-note="a  b\tc"')

    // a `{` inside quotes gets no inserted separator space
    await render('let a = 1', 'js{data="{y}"}', '')
    expect(metas.at(-1)).toBe('{data="{y}"}')
  } finally {
    dispose()
  }
})

test('shares identical in-flight fences but isolates metadata, languages and diffs', async () => {
  let calls = 0
  const [render, dispose] = await highlight('github-light', {
    highlightCache: true,
    codeTransformers: [
      {
        name: 'count',
        pre() {
          calls++
        }
      }
    ]
  })
  try {
    const source = 'const x = 1\nconst y = 2'
    const one = () => render(source, 'ts', '{1}')
    const [a, b] = await Promise.all([one(), one()])
    expect(a).toEqual(b)
    expect(await one()).toEqual(a)
    expect(calls).toEqual(1)
    expect(await render(source, 'ts', '{2}')).not.toEqual(a)
    expect(await render(source, 'text', '{1}')).not.toEqual(a)
    expect(await render(source + ' // [!code ++]', 'ts', '')).toContain(
      'diff add'
    )
    expect(await render(source + ' // [!code --]', 'ts', '')).toContain(
      'diff remove'
    )
    expect(calls).toEqual(5)
  } finally {
    dispose()
  }
})

test('the opt-in web bundle matches full highlighting for the site languages', async () => {
  const [full, disposeFull] = await highlight('github-dark', {
    highlightCache: false
  })
  const [web, disposeWeb] = await highlight(
    'github-dark',
    { shikiBundle: 'web' },
    {
      warn(message) {
        throw new Error(message)
      }
    }
  )
  try {
    for (const lang of [
      'ts',
      'rust',
      'powershell',
      'json',
      'sh',
      'vue',
      'text'
    ]) {
      expect(await web('let n = 1', lang, '')).toEqual(
        await full('let n = 1', lang, '')
      )
    }
  } finally {
    disposeFull()
    disposeWeb()
  }
})
