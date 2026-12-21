import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { MarkdownItAsync } from 'markdown-it-async'
import { pathToFileURL } from 'node:url'

const api: typeof import('../src/index.ts') = await import(
  pathToFileURL(resolve('dist/index.js')).href
)

async function site(t: test.TestContext) {
  const root = await mkdtemp(join(tmpdir(), 'vizepress-lifecycle-'))
  t.after(async () => {
    api.disposeMdItInstance()
    await rm(root, { recursive: true, force: true })
  })
  await mkdir(join(root, 'node_modules/@remakelive'), { recursive: true })
  await symlink(resolve('.'), join(root, 'node_modules/@remakelive/vizepress'), 'junction')
  await symlink(resolve('node_modules/vue'), join(root, 'node_modules/vue'), 'junction')
  await writeFile(join(root, 'package.json'), '{"type":"module"}')
  await writeFile(join(root, 'index.md'), '# Home')
  return root
}

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>(done => { resolve = done })
  return { promise, resolve }
}

test('a build leaves a standalone highlighter in progress', async (t) => {
  const root = await site(t)
  const entered = deferred()
  const resume = deferred()
  const pending = api.createMarkdownRenderer(join(root, 'other'), {
    shikiSetup: () => {
      entered.resolve()
      return resume.promise
    }
  })
  const outcome = Promise.allSettled([pending])
  await entered.promise
  try {
    await api.buildSite({ root })
  } finally {
    resume.resolve()
  }
  const [result] = await outcome
  if (result.status === 'rejected') throw result.reason
  assert.equal(await result.value.renderAsync('Ready'), '<p>Ready</p>\n')
})

function trackHighlighters(config: Awaited<ReturnType<typeof api.resolveConfig>>) {
  const counts = { setups: 0, disposed: 0 }
  config.markdown = {
    shikiSetup(highlighter) {
      counts.setups++
      const dispose = highlighter.dispose.bind(highlighter)
      highlighter.dispose = () => {
        counts.disposed++
        dispose()
      }
    }
  }
  return counts
}

test('closing a programmatic server releases only its highlighter', async (t) => {
  const root = await site(t)
  const config = await api.resolveConfig(root)
  const counts = trackHighlighters(config)
  const standalone = await api.createMarkdownRenderer(
    config.srcDir, config.markdown, config.site.base, config.logger, config.publicDir
  )
  for (let i = 1; i <= 2; i++) {
    const server = await api.createServer(root, { middlewareMode: true }, undefined, config)
    try {
      if (i === 1) await server.restart()
      assert.equal(counts.disposed, i - 1)
    } finally {
      await server.close()
    }
    assert.equal(counts.disposed, i)
    assert.equal(await api.createMarkdownRenderer(
      config.srcDir, config.markdown, config.site.base, config.logger, config.publicDir
    ), standalone)
  }
  api.disposeMdItInstance()
  assert.equal(counts.disposed, 3)
})

test('a build shares the default Markdown renderer across compilers', async (t) => {
  const root = await site(t)
  const prototype: MarkdownItAsync = Object.getPrototypeOf(new MarkdownItAsync())
  const use = t.mock.method(prototype, 'use')
  await api.buildSite({ root })
  assert.equal(new Set(use.mock.calls.map(call => call.this)).size, 1)
})

test('a failed Vite restart leaves the live renderer available until final close', async (t) => {
  const root = await site(t)
  const config = await api.resolveConfig(root)
  const counts = trackHighlighters(config)
  let attempts = 0
  config.vite = {
    plugins: [{
      name: 'fail-first-restart',
      configureServer() {
        return () => {
          if (++attempts === 2) throw new Error('Intentional restart failure')
        }
      }
    }]
  }
  const server = await api.createServer(root, { middlewareMode: true }, undefined, config)
  try {
    const original = server.config
    await server.restart()
    assert.equal(attempts, 2)
    assert.equal(server.config, original)
    assert.equal(counts.disposed, 0)
    await writeFile(join(root, 'after.md'), '# Still live\n\n~~~js\nconst answer = 42\n~~~')
    const output = await server.transformRequest('/after.md')
    assert.match(output?.code ?? '', /Still live/)
    await server.restart()
    assert.equal(attempts, 3)
    assert.notEqual(server.config, original)
    assert.equal(counts.setups, 1)
    assert.equal(counts.disposed, 0)
  } finally {
    await server.close()
  }
  assert.equal(counts.disposed, 1)
})

test('replacement dev sites load unchanged data modules with the current Markdown labels', async (t) => {
  const root = await site(t)
  await mkdir(join(root, '.vizepress'))
  const loader = `import { createContentLoader } from '@remakelive/vizepress'
export default createContentLoader('news*.md', { render: true })`
  await writeFile(join(root, 'news.data.ts'), loader)
  await writeFile(join(root, 'control.data.ts'), loader)

  for (const tipLabel of ['EarlierLabel', 'LaterLabel']) {
    await writeFile(join(root, '.vizepress/config.ts'),
      'export default ' + JSON.stringify({ markdown: { container: { tipLabel } } }))
    await writeFile(join(root, 'news-' + tipLabel + '.md'), '::: tip\n' + tipLabel + ' item\n:::')
    const server = await api.devSite({ root, port: 0 })
    try {
      const result = await server.transformRequest('/news.data.ts')
      assert.ok(result)
      assert.ok(result.code.includes(tipLabel + ' item'))
      if (tipLabel === 'LaterLabel') {
        const fresh = await server.transformRequest('/control.data.ts')
        assert.ok(fresh)
        assert.equal(result.code, fresh.code)
        assert.doesNotMatch(result.code, /EarlierLabel<\/p>/)
      }
      assert.ok(result.code.includes(tipLabel + '</p>'))
    } finally {
      await server.close()
    }
  }
})

test('a loader first requested after another site starts uses its own site', async (t) => {
  const first = await site(t)
  const second = await site(t)
  for (const [root, title] of [[first, 'One'], [second, 'Two']] as const) {
    await writeFile(join(root, 'index.md'), '# ' + title)
    await writeFile(join(root, 'pages.data.ts'),
      `import { createContentLoader } from '@remakelive/vizepress'
export default createContentLoader('index.md', { render: true })`)
  }
  const a = await api.devSite({ root: first, port: 0 })
  try {
    const b = await api.devSite({ root: second, port: 0 })
    try {
      const [left, right] = await Promise.all([
        a.transformRequest('/pages.data.ts'),
        b.transformRequest('/pages.data.ts')
      ])
      assert.match(left?.code ?? '', /One/)
      assert.match(right?.code ?? '', /Two/)
    } finally {
      await b.close()
    }
  } finally {
    await a.close()
  }
})

test('local search and Markdown share page IDs through a project alias', async (t) => {
  const project = await site(t)
  const root = project + '-alias'
  await symlink(project, root, 'junction')
  t.after(() => rm(root, { force: true }))
  await mkdir(join(project, '.vizepress'))
  await mkdir(join(project, 'docs'))
  await writeFile(join(project, '.vizepress/config.ts'),
    "export default { srcDir: 'docs', themeConfig: { search: { provider: 'local' } } }")
  await writeFile(join(project, 'intro.txt'), 'Project introduction')
  await symlink(join(root, 'intro.txt'), join(project, 'docs/part.txt'), 'file')
  await writeFile(join(project, 'docs/index.md'), '# Home\n\n<!-- @include: ./part.txt -->')
  const { dist } = await api.buildSite({ root })
  assert.match(await readFile(join(dist, 'index.html'), 'utf8'), /Project introduction/)
})
