import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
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
  await symlink(resolve('.'), join(root, 'node_modules/@remakelive/vizepress'), 'dir')
  await symlink(resolve('node_modules/vue'), join(root, 'node_modules/vue'), 'dir')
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

test('closing a programmatic server releases only its highlighter', async (t) => {
  const root = await site(t)
  const config = await api.resolveConfig(root)
  let disposed = 0
  config.markdown = {
    shikiSetup(highlighter) {
      const dispose = highlighter.dispose.bind(highlighter)
      highlighter.dispose = () => {
        disposed++
        dispose()
      }
    }
  }
  const standalone = await api.createMarkdownRenderer(
    config.srcDir, config.markdown, config.site.base, config.logger, config.publicDir
  )
  for (let i = 1; i <= 2; i++) {
    const server = await api.createServer(root, { middlewareMode: true }, undefined, config)
    try {
      if (i === 1) await server.restart()
      assert.equal(disposed, i - 1)
    } finally {
      await server.close()
    }
    assert.equal(disposed, i)
    assert.equal(await api.createMarkdownRenderer(
      config.srcDir, config.markdown, config.site.base, config.logger, config.publicDir
    ), standalone)
  }
  api.disposeMdItInstance()
  assert.equal(disposed, 3)
})
