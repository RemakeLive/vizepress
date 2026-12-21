import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

// Internal source imports use the emitted .js extension.
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.includes('/src/') && specifier.startsWith('.') && specifier.endsWith('.js')) {
      return nextResolve(specifier.slice(0, -3) + '.ts', context)
    }
    return nextResolve(specifier, context)
  }
})
const rendererPath: string = '../src/node/markdown/markdown.ts'
const { createMarkdownRenderer, disposeMdItInstance, mergeMarkdownLocales } =
  await import(rendererPath)

test('each Markdown renderer expands includes from its own source root', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'vizepress-renderer-'))
  t.after(async () => {
    disposeMdItInstance()
    hook.deregister()
    await rm(temp, { recursive: true, force: true })
  })
  const first = join(temp, 'first')
  const second = join(temp, 'second')
  for (const [root, content] of [[first, 'First root'], [second, 'Second root']] as const) {
    await mkdir(root)
    await writeFile(join(root, 'include.md'), content)
  }

  const firstRenderer = await createMarkdownRenderer(first)
  const secondRenderer = await createMarkdownRenderer(second)
  const source = '<!-- @include: @/include.md -->'
  assert.equal(await firstRenderer.renderAsync(source, { path: join(first, 'index.md') }), '<p>First root</p>\n')
  assert.equal(await secondRenderer.renderAsync(source, { path: join(second, 'index.md') }), '<p>Second root</p>\n')
})

test('concurrent calls share only identical renderer configuration', async (t) => {
  t.after(disposeMdItInstance)
  let configured = 0
  const options = { config: async () => { configured++ } }
  const [a, b, c] = await Promise.all([
    createMarkdownRenderer('/docs', options, '/first/'),
    createMarkdownRenderer('/docs', options, '/first/'),
    createMarkdownRenderer('/docs', options, '/second/')
  ])
  assert.equal(a, b)
  assert.notEqual(a, c)
  assert.equal(configured, 2)
})

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((complete) => {
    resolve = complete
  })
  return { promise, resolve }
}

test('disposing during async configuration invalidates the pending renderer', async (t) => {
  t.after(disposeMdItInstance)
  const entered = deferred()
  const resume = deferred()
  const options = {
    config: async () => {
      entered.resolve()
      await resume.promise
    }
  }
  const pending = createMarkdownRenderer('/docs', options)
  const rejected = assert.rejects(pending, /renderer initialization was disposed/)
  await entered.promise
  disposeMdItInstance()
  await rejected
  resume.resolve()
  const renderer = await createMarkdownRenderer('/docs', options)
  assert.equal(await renderer.renderAsync('Fresh renderer'), '<p>Fresh renderer</p>\n')
})

test('a rejected configuration is not cached', async (t) => {
  t.after(disposeMdItInstance)
  let calls = 0
  const options = {
    config: () => {
      if (++calls === 1) throw new Error('first configuration failed')
    }
  }
  await assert.rejects(createMarkdownRenderer('/docs', options), /first configuration failed/)
  await createMarkdownRenderer('/docs', options)
  assert.equal(calls, 2)
})

test('repeated locale option merges reuse the renderer', async (t) => {
  t.after(disposeMdItInstance)
  const options = {}
  const locales = { root: { label: 'English', markdown: { } } }
  const first = mergeMarkdownLocales(options, locales)
  const second = mergeMarkdownLocales(options, locales)
  assert.equal(first, second)
  assert.notEqual(first, mergeMarkdownLocales(options, { ...locales }))
  assert.equal(
    await createMarkdownRenderer('/docs', first),
    await createMarkdownRenderer('/docs', second)
  )
})

test('awaiting the same renderer inside a configuration hook rejects rather than deadlocking', async (t) => {
  t.after(disposeMdItInstance)
  const options = {
    highlight: () => '',
    config: async () => {
      await Promise.resolve()
      await assert.rejects(
        createMarkdownRenderer('/docs', options),
        /same Markdown renderer from its configuration hook/
      )
    }
  }
  const renderer = await createMarkdownRenderer('/docs', options)
  assert.equal(await renderer.renderAsync('Ready'), '<p>Ready</p>\n')
})

test('a deferred configuration callback can reuse the completed renderer', async (t) => {
  t.after(disposeMdItInstance)
  const resume = deferred()
  const options = {
    highlight: () => '',
    config: () => {
      deferredRenderer = resume.promise.then(() => createMarkdownRenderer('/docs', options))
    }
  }
  let deferredRenderer: ReturnType<typeof createMarkdownRenderer> | undefined
  const renderer = await createMarkdownRenderer('/docs', options)
  resume.resolve()
  assert.ok(deferredRenderer)
  assert.equal(await deferredRenderer, renderer)
})

test('independent renderer hooks reject cyclic waits and can retry', async (t) => {
  t.after(disposeMdItInstance)
  const timer = setTimeout(disposeMdItInstance, 2000)
  t.after(() => clearTimeout(timer))
  let cyclic = true
  const first = {
    highlight: () => '',
    config: async () => {
      if (cyclic) await createMarkdownRenderer('/docs', second)
    }
  }
  const second = {
    highlight: () => '',
    config: async () => {
      if (cyclic) await createMarkdownRenderer('/docs', first)
    }
  }
  // Both entries are registered before either config hook runs.
  const start = () => [first, second].map(options => createMarkdownRenderer('/docs', options))
  await Promise.all(start().map(pending => assert.rejects(pending, /same Markdown renderer/)))
  cyclic = false
  const [a, b] = await Promise.all(start())
  assert.notEqual(a, b)
})

test('a hook can join an independently started renderer without a cycle', async (t) => {
  t.after(disposeMdItInstance)
  const shared = { highlight: () => '' }
  const pending = createMarkdownRenderer('/docs', shared)
  await createMarkdownRenderer('/docs', {
    highlight: () => '',
    config: async () => {
      assert.equal(createMarkdownRenderer('/docs', shared), pending)
      await pending
    }
  })
})

test('locale merges refresh changed labels and reset on disposal', async (t) => {
  t.after(disposeMdItInstance)
  const options = { highlight: () => '' }
  const markdown = { container: { tipLabel: 'First' } }
  const locales = { root: { label: 'English', markdown } }
  const merge = () => mergeMarkdownLocales(options, locales)
  const render = async () => {
    const renderer = await createMarkdownRenderer('/docs', merge())
    return renderer.renderAsync('::: tip\nBody\n:::', { localeIndex: 'root' })
  }
  assert.match(await render(), /First/)
  markdown.container = { tipLabel: 'Second' }
  assert.match(await render(), /Second/)
  markdown.container.tipLabel = 'Third'
  assert.match(await render(), /Third/)
  const before = merge()
  disposeMdItInstance()
  assert.notEqual(merge(), before)
  markdown.container = { tipLabel: 'Fourth' }
  assert.match(await render(), /Fourth/)
})

test('background warmup can wait for the hook that started it', async (t) => {
  t.after(disposeMdItInstance)
  const timer = setTimeout(disposeMdItInstance, 2000)
  t.after(() => clearTimeout(timer))
  let warmup: ReturnType<typeof createMarkdownRenderer> | undefined
  const first = {
    highlight: () => '',
    config: () => {
      warmup = createMarkdownRenderer('/docs', second)
    }
  }
  const second = {
    highlight: () => '',
    preConfig: async () => {
      await createMarkdownRenderer('/docs', first)
    }
  }
  await createMarkdownRenderer('/docs', first)
  assert.ok(warmup instanceof Promise)
  const renderer = await warmup
  assert.equal(renderer, await createMarkdownRenderer('/docs', second))
  assert.equal(await warmup.then(() => 'ready').finally(() => {}), 'ready')
})

test('customizing omitted locale options leaves renderer defaults untouched', async (t) => {
  t.after(disposeMdItInstance)
  const options = mergeMarkdownLocales()
  options.html = false
  assert.equal(mergeMarkdownLocales().html, undefined)
  const renderer = await createMarkdownRenderer('/other')
  assert.equal(await renderer.renderAsync('<b>ok</b>'), '<p><b>ok</b></p>\n')
})
