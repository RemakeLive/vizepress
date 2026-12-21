import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

process.env.VIZEDOCS_NATIVE = 'markdown'
process.env.VIZEDOCS_ADDON = resolve('target/release/docs.node')
const native: typeof import('../src/node/native.ts') = await import(
  pathToFileURL(resolve('dist/node/native.js')).href
)
const addon = native.nativeAddon('markdown')
const render = native.nativeRenderer({})
assert.ok(addon && render)

// Exercise the binding's normal Result::Err path without triggering a panic.
const renderBatch = addon.renderBatch
const rejectBatch = () => renderBatch('null')
assert.throws(rejectBatch, { name: 'Error', code: 'GenericFailure' })
const page = { path: 'a.md', relativePath: 'a.md', cleanUrls: false }
const source = '# Main {#main}\n'
let batches = 0
try {
  addon.renderBatch = () => {
    batches++
    return rejectBatch()
  }
  const results = await Promise.all([
    render(source, { ...page }),
    render(source, { ...page }),
  ])
  assert.equal(batches, 1)
  assert.deepEqual(results, [undefined, undefined])
} finally {
  addon.renderBatch = renderBatch
}
assert.match((await render(source, page)) ?? '', /id="main"/)
