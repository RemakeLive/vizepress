import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { connect, fragments } from '../src/client/theme-default/support/native-search.ts'

test('native highlights preserve UTF-16 offsets and render markup as text', () => {
  const text = '😀 Préférences <mark>plain</mark>'
  const spans = fragments(text, [[3, 14]])
  assert.deepEqual(spans, [
    { value: '😀 ', marked: false },
    { value: 'Préférences', marked: true },
    { value: ' <mark>plain</mark>', marked: false },
  ])
  assert.equal(spans.map(({ value }) => value).join(''), text)
  for (const ranges of [
    [[-1, 1]],
    [[3, 3]],
    [
      [0, 7],
      [4, 8],
    ],
    [[0, 200]],
  ] as [number, number][][])
    assert.throws(() => fragments(text, ranges), /Invalid excerpt/)
})

test('an excluded locale has an empty query engine and needs no URLs', async () => {
  const index = await connect(null, '')
  assert.deepEqual(await index.query('anything'), [])
})
