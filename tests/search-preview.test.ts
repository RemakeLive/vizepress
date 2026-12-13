import { test } from 'node:test'
import assert from 'node:assert/strict'
import { highlightText } from '../src/client/theme-default/support/search-preview.ts'

test('centers bounded excerpts on deep matches without breaking Unicode', () => {
  for (const [text, term] of [
    ['Configuración', 'configuracion'],
    ['Français', 'francais'],
    ['Ação', 'acao'],
    ['設定', '設定'],
    ['中文', '中文'],
  ] as const) {
    const parts = highlightText('😀'.repeat(500) + text + '後'.repeat(200), [term], 90)
    assert.deepEqual(
      parts.filter((p) => p.marked).map((p) => p.value),
      [text],
    )
    assert.ok(Array.from(parts.map((p) => p.value).join('')).length <= 92)
  }
})

test('treats match terms, markup and repeated words literally', () => {
  const input = '<img src=x> C++ (a)* C++'
  const parts = highlightText(input, ['C++', '(a)*', ''])
  assert.equal(parts.map((p) => p.value).join(''), input)
  assert.deepEqual(
    parts.filter((p) => p.marked).map((p) => p.value),
    ['C++', '(a)*', 'C++'],
  )
  assert.deepEqual(highlightText('abc', []), [{ marked: false, value: 'abc' }])
})
