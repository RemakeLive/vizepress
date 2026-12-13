import { test } from 'node:test'
import assert from 'node:assert/strict'
import { preparePage, insertBlocks, type PreparedPages } from '../src/node/staticPage.ts'

const wrap = (html: string, setup = '') =>
  '<script lang="ts">\nexport const __pageData = JSON.parse("{}")</script>\n' +
  setup +
  '<template><div>' +
  html +
  '</div></template>'

test('static groups count DOM nodes and keep dynamic subtrees in the compiler', () => {
  const input = wrap(
    '<h1 title="&quot;">A &amp; B</h1>\n<ul>\n<li>First</li>\n</ul>\n' +
      '<p>{{ value }}</p><Demo/><p><img src="./cover.png"></p>' +
      '<button @click="inc">Click</button><span ref="target">Title</span>' +
      '<pre v-pre><code>{{ literal }}\n  &lt;tag&gt; "verbatim"</code></pre>',
    '<script setup lang="ts">const value = 1</script>\n',
  )
  const page = preparePage(input, 'a.md', true, new Map(), false)
  assert.deepEqual(page.blocks, [
    '<h1 title="&quot;">A &amp; B</h1><ul><li>First</li></ul>',
    '<pre><code>{{ literal }}\n  &lt;tag&gt; "verbatim"</code></pre>',
  ])
  assert.match(page.source, /_0__',2\)/)
  assert.match(page.source, /_1__',1\)/)
  assert.match(page.source, /{{ value }}.*<Demo.*:src=.*@click=.*ref="target"/)
  assert.match(page.source, /cover\.png\?url/)
  assert.equal(page.source.match(/<script setup/g)?.length, 1)
})

test('SSR consumes only a matching prepared page and changes invalidate the hash', () => {
  const cache: PreparedPages = new Map()
  const source = wrap('<p>Original</p>')
  const first = preparePage(source, 'a.md', true, cache, false)
  assert.equal(preparePage(source, 'a.md', true, cache, true), first)
  assert.equal(cache.size, 0)
  preparePage(source, 'a.md', true, cache, false)
  const second = preparePage(wrap('<p>Changed</p>'), 'a.md', true, cache, true)
  assert.notEqual(first.digest, second.digest)
  assert.deepEqual(second.blocks, ['<p>Changed</p>'])
  assert.equal(cache.size, 0)
})

test('only the requested page is stripped when chunks share code', () => {
  const first = preparePage(
    wrap('<p>` ${example} $&amp; \\</p>'),
    'a.md',
    true,
    new Map(),
    false,
  )
  const second = preparePage(wrap('<p>Second</p>'), 'b.md', true, new Map(), false)
  const pages = new Map([
    [first.digest, first],
    [second.digest, second],
  ])
  const chunk =
    '"__VD_BLOCK_' + first.digest + '_0__","__VD_BLOCK_' + second.digest + '_0__"'
  assert.equal(
    insertBlocks(chunk, pages),
    [...first.blocks, ...second.blocks].map((s) => JSON.stringify(s)).join(','),
  )
  assert.equal(insertBlocks(chunk, pages, first.digest), '"","<p>Second</p>"')
})

test('unrecognized wrappers and pages requiring compiler transforms use the regular path', () => {
  for (const input of [
    '<template><p>plain Vue</p></template>',
    wrap('<p>scoped</p>') + '<style scoped>p{color:red}</style>',
    wrap('<p>__VD_BLOCK_</p>'),
    wrap('<p v-if="ready">Ready</p><Demo/><p v-html="content"/>'),
    wrap('<div><textarea>text</textarea></div>'),
  ]) {
    const page = preparePage(input, 'page.md', true, new Map(), false)
    assert.deepEqual(page.blocks, [])
    assert.equal(page.source, input)
  }
})
